import SwiftUI
import UserNotifications

let ink=Color(red:0.08,green:0.12,blue:0.24)
let coral=Color(red:0.78,green:0.15,blue:0.24)
let teal=Color(red:0.02,green:0.46,blue:0.42)
struct Brand:View {
    var body:some View {
        HStack(spacing:12){
            Image(uiImage:UIImage(named:"Logo") ?? UIImage()).resizable().scaledToFit().frame(width:48,height:48).background(.white).clipShape(RoundedRectangle(cornerRadius:12))
            VStack(alignment:.leading){Text("EICT").font(.title2.bold()); Text("TEACHER").font(.caption.bold()).tracking(2)}
        }
    }
}
@main struct TeacherApp:App {
    @StateObject private var store=Store()
    @Environment(\.scenePhase) var phase
    var body:some Scene{
        WindowGroup {
            Group {
                if store.restoring {ProgressView("Opening EICT…")}
                else if store.ready {
                    TabView {
                        Home().tabItem{Label("Today",systemImage:"house.fill")}
                        Roster().tabItem{Label("Students",systemImage:"person.2.fill")}
                        Compose().tabItem{Label("Notices",systemImage:"megaphone.fill")}
                        Reminders().tabItem{Label("Reminders",systemImage:"bell.fill")}
                    }
                }else{Login()}
            }
            .environmentObject(store).tint(coral)
            .task{await store.resume()}
            .task(id:store.ready && phase == .active && !store.restoring){
                guard store.ready && phase == .active && !store.restoring else{return}
                var round=0
                while !Task.isCancelled {
                    do{try await Task.sleep(nanoseconds:20_000_000_000)}catch{return}
                    round+=1
                    if round%15==0 {await store.sync()}else{await store.room()}
                }
            }
            .alert("EICT Teacher",isPresented:Binding(get:{!store.error.isEmpty},set:{if !$0{store.error=""}})){Button("OK"){store.error=""}}message:{Text(store.error)}
        }
    }
}
struct Login:View{
    @EnvironmentObject var store:Store
    @State private var password=""
    var body:some View{
        ZStack {
            ink.ignoresSafeArea()
            ScrollView{
                VStack(alignment:.leading,spacing:22){
                    Brand().foregroundStyle(.white).padding(.top,42)
                    Text("Your classroom").font(.largeTitle.bold()).foregroundStyle(.white)
                    VStack(alignment:.leading,spacing:18){
                        Text("Teacher sign in").font(.title2.bold())
                        Text(owner).font(.subheadline).foregroundStyle(.secondary)
                        SecureField("EICT password",text:$password).textContentType(.password).padding().background(Color(.secondarySystemBackground)).cornerRadius(12)
                        Button{let value=password;password="";Task{await store.signIn(value)}}label:{
                            Text(store.busy ? "Signing in…":"Sign in").bold().frame(maxWidth:.infinity).padding(.vertical,8)
                        }.buttonStyle(.borderedProminent).disabled(password.isEmpty || store.busy)
                    }.padding(22).background(Color(.systemBackground)).cornerRadius(24)
                    Text("Use the same teacher account as your EICT dashboard.").font(.footnote).foregroundStyle(.white.opacity(0.8))
                }.padding(24)
            }
        }
    }
}
struct Home:View {
    @EnvironmentObject var store:Store
    @State private var confirm=false
    var body:some View {
        NavigationStack{
            List{
                Section{
                    VStack(alignment:.leading,spacing:22){
                        HStack{Brand();Spacer();Text(Date(),format:.dateTime.weekday(.abbreviated).day().month()).font(.subheadline)}
                        HStack{
                            VStack(alignment:.leading){Text("\(store.people.count)").font(.largeTitle.bold());Text("Students")}
                            Spacer()
                            VStack(alignment:.trailing){Text(store.roomError.isEmpty ? String(store.present.count):"–").font(.largeTitle.bold());Text("In the room")}
                        }.font(.subheadline)
                    }.foregroundStyle(.white).padding(.vertical,8)
                }.listRowBackground(ink)
                Section("Virtual classroom"){
                    if !store.roomError.isEmpty {Text(store.roomError).foregroundStyle(.secondary)}
                    else if store.present.isEmpty {Label("No students in the room",systemImage:"chair").foregroundStyle(.secondary)}
                    else {ForEach(store.present.keys.sorted(),id:\.self){id in Label(store.present[id] ?? "Student",systemImage:"circle.fill").foregroundStyle(teal)}}
                }
                Section("Recently registered"){
                    ForEach(store.people.prefix(4)){s in NavigationLink(destination:Marks(s:s)){StudentCell(s:s)}}
                    if store.people.isEmpty{Text("Pull down to refresh.").foregroundStyle(.secondary)}
                }
                Section("While this app is open"){
                    if store.activity.isEmpty{Text("New registrations and classroom entries appear here.").foregroundStyle(.secondary)}
                    ForEach(store.activity.indices,id:\.self){i in Text(store.activity[i]).font(.subheadline)}
                }
                if let date=store.lastSync {Text("Roster synced "+date.formatted(date:.omitted,time:.shortened)).font(.caption).foregroundStyle(.secondary)}
            }.refreshable{await store.sync()}
            .navigationTitle("Today").navigationBarTitleDisplayMode(.inline)
            .toolbar{
                ToolbarItem(placement:.navigationBarLeading){Button("Sign out"){confirm=true}}
                ToolbarItem(placement:.navigationBarTrailing){Button{Task{await store.sync()}}label:{Image(systemName:"arrow.clockwise")}}
            }.confirmationDialog("Sign out and clear local reminders?",isPresented:$confirm){Button("Sign out",role:.destructive){store.logout()}}
        }
    }
}
struct StudentCell:View{
    let s:Student
    var body:some View{
        HStack(spacing:12){
            Text(String(s.name.prefix(1)).uppercased()).font(.headline).foregroundStyle(teal).frame(width:38,height:38).background(teal.opacity(0.1)).clipShape(Circle())
            VStack(alignment:.leading,spacing:3){Text(s.name).font(.headline);Text(s.code+"  ·  "+s.batch).font(.caption).foregroundStyle(.secondary)}
        }.padding(.vertical,3)
    }
}
struct Roster:View{
    @EnvironmentObject var store:Store
    @State private var search=""
    @State private var batch=""
    var filtered:[Student]{store.people.filter{(batch.isEmpty || $0.batch==batch) && (search.isEmpty || ($0.name+" "+$0.code).localizedCaseInsensitiveContains(search))}}
    var body:some View{
        NavigationStack{
            List{
                Picker("Batch",selection:$batch){Text("All").tag("");ForEach(batches,id:\.self){Text($0).tag($0)}}.pickerStyle(.segmented)
                Section("\(filtered.count) students"){
                    ForEach(filtered){s in NavigationLink(destination:Marks(s:s)){StudentCell(s:s)}}
                }
            }.navigationTitle("Students").searchable(text:$search,prompt:"Name or student number").refreshable{await store.sync()}
        }
    }
}
struct Marks:View{
    @EnvironmentObject var store:Store
    let s:Student
    @State private var rows=[ResultRow]()
    @State private var status="Loading marks…"
    func load()async{
        do{rows=try await store.marks(s);status="No weekly marks yet."}catch{status=error.localizedDescription}
    }
    var body:some View{
        List{
            Section{StudentCell(s:s);LabeledContent("Class",value:s.track.capitalized)}
            Section("Weekly marks"){
                if rows.isEmpty{Text(status).foregroundStyle(.secondary)}
                ForEach(rows){r in
                    VStack(alignment:.leading,spacing:8){
                        HStack{Text("Week \(r.id)").bold();Spacer();Text(r.mark+"%").bold().foregroundStyle(teal)}
                        ProgressView(value:min(100,max(0,Double(r.mark) ?? 0)),total:100).tint(teal)
                        if !r.note.isEmpty{Text(r.note).font(.footnote).foregroundStyle(.secondary)}
                    }.padding(.vertical,6)
                }
            }
        }.navigationTitle("Results").task{await load()}.refreshable{await load()}
    }
}
struct Compose:View{
    @EnvironmentObject var store:Store
    @State private var batch=batches[0]
    @State private var group="all"
    @State private var title=""
    @State private var message=""
    @State private var status=""
    @State private var confirm=false
    @State private var busy=false
    var body:some View{
        NavigationStack{
            Form{
                Section("Audience"){
                    Picker("Batch",selection:$batch){ForEach(batches,id:\.self){Text($0).tag($0)}}
                    Picker("Group",selection:$group){Text("Everyone").tag("all");Text("Live").tag("live");Text("Private").tag("solo");Text("Recorded").tag("rec")}
                }
                Section("Class notice"){
                    TextField("Title",text:$title)
                    TextField("Write a message",text:$message,axis:.vertical).lineLimit(4...8)
                    Text("\(title.count)/90 title · \(message.count)/230 message").font(.caption).foregroundStyle(.secondary)
                }
                Section{
                    Button(busy ? "Sending…":"Review and send"){confirm=true}.disabled(busy || title.trimmingCharacters(in:.whitespacesAndNewlines).isEmpty || message.trimmingCharacters(in:.whitespacesAndNewlines).isEmpty || title.utf16.count>90 || message.utf16.count>230)
                    if !status.isEmpty{Text(status).font(.callout)}
                }footer:{Text("Appears on the class board and subscribed devices. Keep private information out of notices.")}
            }.navigationTitle("Notices").disabled(busy)
            .alert("Send to \(batch) · \(group)?",isPresented:$confirm){
                Button("Cancel",role:.cancel){}
                Button("Send"){busy=true;Task{defer{busy=false};do{status=try await store.notice(title,message,batch+"."+group);title="";message=""}catch{status=error.localizedDescription}}}
            }message:{Text(title+"\n"+message)}
        }
    }
}
struct Reminders:View{
    @State private var batch=batches[0]
    @State private var day=4
    @State private var time=Date()
    @State private var status=""
    @State private var list=[UNNotificationRequest]()
    let center=UNUserNotificationCenter.current()
    func reload()async{list=await center.pendingNotificationRequests()}
    func add()async{
        do{
            guard try await center.requestAuthorization(options:[.alert,.sound]) else{status="Allow alerts in iPhone Settings.";return}
            var c=Calendar(identifier:.gregorian);c.timeZone=TimeZone(identifier:"Asia/Colombo")!
            var parts=c.dateComponents([.hour,.minute],from:time);parts.weekday=day;parts.timeZone=c.timeZone
            let content=UNMutableNotificationContent()
            content.title="EICT · "+batch
            content.body=c.weekdaySymbols[day-1]+String(format:" %02d:%02d · Class reminder",parts.hour ?? 0,parts.minute ?? 0)
            content.sound = .default
            try await center.add(UNNotificationRequest(identifier:batch+content.body,content:content,trigger:UNCalendarNotificationTrigger(dateMatching:parts,repeats:true)))
            status="Weekly reminder saved.";await reload()
        }catch{status=error.localizedDescription}
    }
    var body:some View{
        NavigationStack{
            Form{
                Section("My weekly reminder"){
                    Picker("Batch",selection:$batch){ForEach(batches,id:\.self){Text($0).tag($0)}}
                    Picker("Day",selection:$day){ForEach(1...7,id:\.self){d in Text(Calendar.current.weekdaySymbols[d-1]).tag(d)}}
                    DatePicker("Sri Lanka time",selection:$time,displayedComponents:.hourAndMinute).environment(\.timeZone,TimeZone(identifier:"Asia/Colombo")!)
                    Button("Add reminder"){Task{await add()}}
                    if !status.isEmpty{Text(status)}
                }
                Section("On this iPhone"){
                    ForEach(list,id:\.identifier){r in VStack(alignment:.leading){Text(r.content.title).bold();Text(r.content.body).font(.caption)}}
                    .onDelete{indices in center.removePendingNotificationRequests(withIdentifiers:indices.map{list[$0].identifier});list.remove(atOffsets:indices)}
                }
                Text("These reminders are local to your phone. Registration and classroom activity refresh while the app is open.").font(.footnote).foregroundStyle(.secondary)
            }.navigationTitle("Reminders").task{await reload()}
        }
    }
}
