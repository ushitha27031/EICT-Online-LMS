import Foundation
import SwiftUI
import Security
import UserNotifications

typealias Obj = [String:Any]
let batches = ["AL-27","AL-27-SI","AL-28"]
let owner = "ushithasamudaya@gmail.com"
struct Issue: LocalizedError {
    let message:String
    init(_ message:String){self.message=message}
    var errorDescription:String? { message }
}
struct Student:Identifiable {
    let id:String
    let name:String
    let code:String
    let batch:String
    let track:String
    init(_ doc:Obj){
        id = (doc["name"] as? String ?? "").components(separatedBy:"/").last ?? ""
        let f = doc["fields"] as? Obj ?? [:]
        func value(_ key:String)->String { (f[key] as? Obj)?["stringValue"] as? String ?? "" }
        name=value("name"); code=value("code"); batch=value("batch"); track=value("track")
    }
}
struct ResultRow:Identifiable {
    let id:Int
    let mark:String
    let note:String
}
enum Vault {
    static let query:Obj = [kSecClass as String:kSecClassGenericPassword,kSecAttrService as String:"com.eictonline.teacher",kSecAttrAccount as String:"session"]
    static func read()->String? {
        var q=query
        q[kSecReturnData as String]=true
        var result:CFTypeRef?
        guard SecItemCopyMatching(q as CFDictionary,&result)==errSecSuccess,let data=result as? Data else{return nil}
        return String(data:data,encoding:.utf8)
    }
    static func clear(){SecItemDelete(query as CFDictionary)}
    static func write(_ token:String){
        clear()
        var q=query
        q[kSecAttrAccessible as String]=kSecAttrAccessibleWhenUnlockedThisDeviceOnly
        q[kSecValueData as String]=Data(token.utf8)
        SecItemAdd(q as CFDictionary,nil)
    }
}
@MainActor final class Store:ObservableObject {
    @Published var ready=false
    @Published var busy=false
    @Published var restoring=true
    @Published var people=[Student]()
    @Published var present=[String:String]()
    @Published var error=""
    @Published var roomError=""
    @Published var activity=[String]()
    @Published var lastSync:Date?
    private var known:Set<String>?, lastRoom:Set<String>?
    private var uid="", token="", expiry=Date.distantPast
    private let key="AIzaSyBi5RuRaKiiu5vjF-12WZwgx5rBWJkvanM"
    private let base="https://firestore.googleapis.com/v1/projects/eict-60955/databases/(default)/documents/"
    private let worker="https://eict-alerts.ushithasamudaya.workers.dev/"
    private let session=URLSession(configuration:.ephemeral)
    private var generation=0
    private func request(_ url:String,_ method:String="GET",_ body:Obj?=nil,auth:Bool=true,missing:Bool=false) async throws -> Obj {
        let ticket=generation
        if auth && Date()>=expiry { try await refresh() }
        guard let target=URL(string:url) else{throw Issue("Invalid address.")}
        var req=URLRequest(url:target,timeoutInterval:20)
        req.httpMethod=method
        if auth {req.setValue("Bearer "+token,forHTTPHeaderField:"Authorization")}
        if let body, url.hasPrefix("https://securetoken.googleapis.com/"), let refresh=body["refresh_token"] as? String {
            req.httpBody=Data(("grant_type=refresh_token&refresh_token="+(refresh.addingPercentEncoding(withAllowedCharacters:.alphanumerics) ?? "")).utf8)
            req.setValue("application/x-www-form-urlencoded",forHTTPHeaderField:"Content-Type")
        } else if let body {
            req.httpBody=try JSONSerialization.data(withJSONObject:body)
            req.setValue("application/json",forHTTPHeaderField:"Content-Type")
        }
        if url==worker { req.setValue("https://eictonline.com",forHTTPHeaderField:"Origin") }
        let (data,res)=try await session.data(for:req)
        guard ticket==generation else{throw CancellationError()}
        let status=(res as? HTTPURLResponse)?.statusCode ?? 0
        if status==404 && missing{return [:]}
        guard (200..<300).contains(status) else {
            if !auth {throw Issue("Sign-in failed. Check your teacher account and password.")}
            throw Issue(status==403 ? "Access denied. Check your teacher permissions and email verification." : "Service returned \(status). Please try again.")
        }
        if data==Data("null".utf8){return [:]}
        guard let obj=try JSONSerialization.jsonObject(with:data) as? Obj else{throw Issue("Unexpected data format.")}
        return obj
    }
    func signIn(_ password:String) async {
        busy=true; defer{busy=false}
        do {
            let r=try await request("https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key="+key,"POST",["email":owner,"password":password,"returnSecureToken":true],auth:false)
            guard let fresh=r["refreshToken"] as? String,let access=r["idToken"] as? String else{throw Issue("Sign in again.")}
            try await establish(access,fresh)
            await sync()
        }catch{self.error=error.localizedDescription}
    }
    private func establish(_ access:String,_ fresh:String) async throws {
        let profile=try await request("https://identitytoolkit.googleapis.com/v1/accounts:lookup?key="+key,"POST",["idToken":access],auth:false)
        guard let account=(profile["users"] as? [Obj])?.first,(account["email"] as? String)?.lowercased()==owner,let id=account["localId"] as? String else{throw Issue("Teacher account required.")}
        uid=id;token=access;expiry=Date().addingTimeInterval(3000);Vault.write(fresh);ready=true
    }
    private func refresh() async throws {
        guard let saved=Vault.read() else{throw Issue("Please sign in again.")}
        let r=try await request("https://securetoken.googleapis.com/v1/token?key="+key,"POST",["grant_type":"refresh_token","refresh_token":saved],auth:false)
        guard let access=r["id_token"] as? String,let fresh=r["refresh_token"] as? String else{throw Issue("Please sign in again.")}
        try await establish(access,fresh)
    }
    func resume() async {
        defer{restoring=false}
        guard Vault.read() != nil else{return}
        do{try await refresh();await sync()}catch{self.error=error.localizedDescription}
    }
    func logout(){
        generation+=1;Vault.clear();token="";uid="";ready=false;expiry = .distantPast
        people=[];present=[:];activity=[];known=nil;lastRoom=nil;lastSync=nil;roomError="";error=""
        UNUserNotificationCenter.current().removeAllPendingNotificationRequests()
    }
    func sync() async {
        guard ready else{return}
        do{
            var page="", list=[Student]()
            repeat {
                let q=page.isEmpty ? "" : "&pageToken="+page.addingPercentEncoding(withAllowedCharacters:.alphanumerics)!
                let response=try await request(base+"students?pageSize=300&orderBy=__name__"+q)
                list += (response["documents"] as? [Obj] ?? []).map(Student.init).filter{$0.id != uid && !$0.code.isEmpty}
                page=response["nextPageToken"] as? String ?? ""
            }while !page.isEmpty
            let ids=Set(list.map(\.id))
            if let known {for s in list where !known.contains(s.id){record(s.name+" registered · "+s.batch)}}
            known=ids
            people=list.sorted{$0.code.localizedStandardCompare($1.code) == .orderedDescending}
            lastSync=Date()
        }catch{if ready{self.error=error.localizedDescription}}
        await room()
    }
    func room() async {
        guard ready else{return}
        do{
            if Date()>=expiry {try await refresh()}
            let r=try await request("https://eict-60955-default-rtdb.asia-southeast1.firebasedatabase.app/vc/main/players.json?auth="+token,auth:false)
            var map=[String:String]()
            for (id,item) in r where id != uid {if let name=(item as? Obj)?["n"] as? String {map[id]=name}}
            if let lastRoom {for (id,n) in map where !lastRoom.contains(id){record(n+" entered the classroom")}}
            present=map;lastRoom=Set(map.keys);roomError=""
        }catch{roomError="Room status unavailable. Pull to refresh."}
    }
    func record(_ text:String){
        activity.insert(Date().formatted(date:.omitted,time:.shortened)+"  ·  "+text,at:0)
        activity=Array(activity.prefix(25))
    }
    func marks(_ s:Student) async throws ->[ResultRow] {
        guard s.code.range(of:"^[A-Za-z0-9_-]+$",options:.regularExpression) != nil else{throw Issue("Check the student number.")}
        let doc=try await request(base+"marks/"+s.code,missing:true)
        let f=doc["fields"] as? Obj
        let weeks=((f?["weeks"] as? Obj)?["mapValue"] as? Obj)?["fields"] as? Obj ?? [:]
        return weeks.compactMap{ k,v -> ResultRow? in
            guard let number=Int(k),let fields=((v as? Obj)?["mapValue"] as? Obj)?["fields"] as? Obj,let mark=fields["mark"] as? Obj else{return nil}
            let score=mark["integerValue"] as? String ?? (mark["doubleValue"] as? NSNumber)?.stringValue ?? "–"
            return ResultRow(id:number+1,mark:score,note:(fields["note"] as? Obj)?["stringValue"] as? String ?? "")
        }.sorted{$0.id>$1.id}
    }
    func notice(_ title:String,_ message:String,_ group:String) async throws ->String {
        let data:Obj=["title":["stringValue":title],"msg":["stringValue":message],"to":["arrayValue":["values":[["stringValue":group]]]],"batches":["arrayValue":["values":group.hasSuffix(".all") ? [["stringValue":String(group.dropLast(4))]] : []]],"at":["timestampValue":ISO8601DateFormatter().string(from:Date())],"by":["stringValue":"sir"]]
        _=try await request(base+"notices","POST",["fields":data])
        do{
            _=try await request(worker,"POST",["action":"notice","to":[group],"title":title,"message":message])
            return "On the notice board. App alerts queued."
        }catch{return "Saved to the board. Push delivery unconfirmed. Check teacher email verification before sending another notice."}
    }
}
