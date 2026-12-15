# Version history

**One number for the whole website**, in `version.js` (`var V = '…'`). Every page
shows it in a small tab on the **left edge, half-way down**: `v5.1.0 · 26 Nov`.

- After an update is merged, open any page. If the tab shows the new number, the
  update is live.
- If your browser still has the old page, the tab turns **gold**:
  *New version v… — tap to refresh*. Tap it.
- Tap the tab any time to see the version, what changed, and "Check again".

Each update bumps `V`, `DATE` and `NOTE` in `version.js`.

**How to count:** `5.1.0` is major.minor.patch. Fixing a bug → `5.1.1`. Adding a
feature → `5.2.0`. Rebuilding the whole thing → `6.0.0`.

---

**5.27.0** (15 Dec 2026) — **Birthdays** and **Income**:
- **Birthday at sign-up:** the class pages now ask for the birthday when a student joins.
- **Sir can type it in:** Admin → Students → each card has 🎂 Birthday. The new **🎂 Birthdays** box lists the students
  with no birthday saved, so you can fill them in quickly.
- **On the birthday:** when the student opens their class page they see a **Happy birthday** card (with their age) and
  flowers falling down the page. If the browser allows notifications, they get one too. If they do not come in that
  day, it shows the **first day they come in after it** ("a little late"), up to 45 days later. It shows once a year;
  on the birthday itself a few flowers fall on later visits too.
- **Admin → Students → 🎂 Birthdays:** shows today's and the next two weeks' birthdays. On the day, **📱 Send to phone**
  sends the wish to their ntfy app, or use **WhatsApp**.
- **Admin → Income (new page):**
  - What you have **received**, and what is **still due**.
  - The split between private classes and live classes.
  - **Received each month** (hover a month for the details; also shown as a table).
  - **Each student**: paid and still due.
  - Filters: all time, this year, this month or last month; private, live or both.
- **Firestore rules changed:** a student may mark this year's birthday wish as seen. **Publish the rules.**

**5.26.0** (15 Dec 2026) — **Live class fees from the day each student joined**:
- **Class began on** (per class): English medium from 1 Sep 2026, Sinhala medium from 1 Oct 2026. You can change
  it in the card. There is no fee for months before it.
- **Joined** date for each student: it starts as the day they made their account, and sir can change it in the list.
  There is no fee for months before they joined.
- **The month they joined:** joined on or before the 15th → full fee. Joined after the 15th → **half** fee. Their
  bill lists only the classes from the day they joined.
- **✏️ Amount:** change the fee of one month for one student. Type 0 to remove that month, or leave it empty to go
  back to the normal amount. The list shows "amount set by sir (normal …)".
- **Earlier months:** each student shows the months since joining that are still not paid. Totals show "Earlier months
  due". The WhatsApp reminder and the bill PDF list them, with a **Total due**.
- The student's Payments tab uses the same rules (half month, no fee, sir's amount).
- **Firestore rules changed:** a student cannot set their own join date or month fees, not even at sign-up.
  **Publish the rules.**

**5.25.0** (15 Dec 2026) — **Live group class: monthly fees in one place**:
- Admin → **Private timetable** → new card **Live class · monthly fees**, under Charges and bills.
- Pick the **class** (English / Sinhala medium …) and the **month** (‹ ›).
- **Class days** come from the class timetable (e.g. every Saturday). Tap a day to mark **no class** (tap again to bring
  it back). **+ Add a day** adds an extra class.
- **Fee this month** starts from the class page's fee and can be changed for one month.
- Every live student of that class is listed as **Paid** or **Due**. **Mark paid** / **Undo** uses the same months as
  the student card. Totals show received and still due.
- **Remind** opens WhatsApp with the month, fee and class dates. **Bill PDF** downloads that student's bill for the
  month with every class date, the time and the monthly fee (and PAID once paid).
- Students' **Payments** tab now shows "Months paid" and this month's classes, fee and Paid / Not paid.
- Fixed: Charges and bills did not draw when there were no private bookings yet.
- **Firestore rules changed:** new `liveMonths` (class days of a month). Students can read them, only sir can change
  them. **Publish the rules.**

**5.24.0** (15 Dec 2026) — **Group classes** (two or more students in one class, each paying on their own):
- **Phone → Today → Class with other students:** tick everyone in the class (search by name or number). Type
  **Price for each student** (for example 2000), or leave it empty to use each student's own price. Tap **▶ Start class
  now — 2 students**. The confirm shows each name, their price and the total.
- Each student gets the class on **their own** booking and bill. One can pay now and the other later; each is marked
  paid on its own in Admin → Charges.
- On a class already on today's list, **Group class? Add other students ↓** ticks that student. Then tick the others.
- Today shows "group with …" on each student. Admin → Charges shows a green "group · with …" tag. The student's
  payments page says "group class" (no other names).
- **Admin → Private timetable → Add a past class:** a new **Price for this class** box and **Group class? Tick the
  other students** add a past group class for everyone at once.

**5.23.0** (15 Dec 2026) — **One tap when a one-to-one class starts** (phone page, `Teacher.html`):
- The phone page now opens on **Today**: today's one-to-one classes in time order. A class moved to today for
  this week is included and marked "moved this week".
- **▶ Start class**: one tap (and OK) saves that the class was held. The date and the time come from the phone's
  clock, and the price is the student's own price or the normal price for their mode. Admin → Charges counts it
  like any other class held.
- **Undo** removes today's class if it was a mistake. **Didn't happen today** records a missed class, which is
  not charged.
- **Class with another student**: pick any student and tap **▶ Start class now**, for an extra class or a
  swapped day. It joins the student's weekly booking, or is kept on a record-only booking that never shows in
  the timetable.
- **Time**: a line at the top shows the next class and how long until it, or "In class with … · ends about …"
  while a class is running. A class that is past its time and not started shows in red. Below that: classes
  held, classes to go and the rupees earned today.
- Alerts tab → **One class lasts** (45 min to 3 hours, default 1 hour) sets the "ends about" time.
- **Online or physical, changed by sir:** Admin → **Students** → a student's card → **🔁 Online / physical…**
  switches them between Online on Zoom, Home visit · Colombo and Home visit · Gampaha. This fixes students who
  picked the wrong one. The normal price follows the new choice (a special price stays). Sir is asked whether
  unpaid classes already held should take the new price. Students still cannot change it themselves.

**5.22.0** (15 Dec 2026) — **A special price for a one-to-one student**:
- Admin → **Students** → a student's card → **✏️ Price**: type the price per class for that student, online or home
  visit. Leave it empty to go back to the normal price for their mode.
- The card shows "· special price" and the normal price struck through.
- New classes use the student's price. Sir is asked whether unpaid classes already held should change to it.
  Paid classes never change.
- The student's own payments page uses their price.
- **Firestore rules changed:** a student cannot set or change their own price, not even at sign-up.

**5.21.0** (14 Dec 2026) — **Ticks and crosses in the right place**:
- **Why marks landed in the wrong place:** Claude got the paper as a PDF and had to guess where each line was.
  Page numbers could be counted together with the question paper, and phone scans that are turned or cropped
  shifted every mark.
- **Now:**
  - Each of the student's pages is turned into a picture with a light red **coordinate grid**. The numbers along the
    edges are percent of the width and height.
  - Each picture is labelled "STUDENT PAGE k of N". Claude reads every position off the grid.
  - This happens in the student's browser when they send the paper (automatic marking), or in sir's browser on
    🤖 Mark with AI.
  - The marked PDF is made from **the same pictures** (without the grid), so every mark lands where Claude put it.
- If the pictures cannot be made (an unusual file), the paper is still marked as before.
- **Apps Script changed** (paste the new code and deploy a new version). No rules change.

**5.20.1** (14 Dec 2026) — **MCQs are marked from the paper**:
- Removed: students typing their MCQ answers on the site, and "Part A — number of MCQ questions" in the Study plan.
  The MCQs are on the paper students send.
- Still there: **Part A (MCQ) marks** in the marking scheme (e.g. 40, Part B gets the rest). Claude marks each MCQ on
  the paper (✓ / ✗) and lists them in the mark summary ("Q1: (2) ✓").
- **Apps Script changed slightly** (for the MCQ list): paste the new code and deploy a new version.

**5.20.0** (14 Dec 2026) — **Marked like a teacher**:
- **On the student's own pages:**
  - a red ✓ at each correct point, line or table row
  - a ✗ on each mistake, with the right answer written beside it
  - circled marks for every sub-question ("2/2", "5½/6")
  - red explanation boxes in empty space where marks were lost, with "Question N total"
  - a **MARKS** band across the top (Part A / Part B / TOTAL)
  - a **mark summary** at the end, with the MCQ answers ticked

  The extra report pages are gone. Sinhala prints correctly.
- **Part A MCQ answers:** a week can have **Part A — number of MCQ questions** (Study plan). Students type their MCQ
  answers (1–5) when they send the paper, and Claude marks them with the rest. Before, only Part B was marked, so
  a 54/60 paper showed as 55/100.
- **Part A marks** in the week's marking scheme (e.g. 40). Part B gets the rest of the 100, and the mark box is the total.
- **Apps Script changed** (paste the new code and deploy a new version). No rules change.
- Also: "Something went wrong (signin)" now explains that the Apps Script is still the old version.

**5.19.1** (14 Dec 2026) — AI marking: "Something went wrong (signin)" now explains that the Apps Script at the
Drive-upload URL is still the old code, and how to deploy the new version (and check the URL shows `"v":2`).

**5.19.0** (14 Dec 2026) — **Automatic AI marking with a marked PDF**:
- **Marks itself:** with "Mark every paper automatically" on, a student's page tells the Apps Script the moment they send a
  weekly paper. Claude gets the week's marking scheme, the question paper and the answers. A student can trigger this
  at most 3 times per paper.
- **Real marking, not just a total:** for every question Claude gives ✓ right, ✗ wrong or ◐ partly right, the correct
  answer, and why marks were lost (also for essay-type answers), plus where the answer sits on the page.
- **The marked PDF:** the student's own pages with ✓ / ✗ and marks in the margin, the total on page 1, and a marking
  report page with correct answers and reasons (Sinhala prints correctly). **👁 See** or **⬇ Download** it. To fix
  something, upload your own corrected PDF.
- **✅ Approve & send:** the PDF is saved in your study plan Drive folder under **English/Sinhala Medium → Week NN →
  Answer sheets** (folders made if missing), then the mark and the paper go to the student. Nothing goes out before you approve.
- **Apps Script changed** (paste the new code and deploy a new version). No rules change.

**5.18.0** (14 Dec 2026) — **Marking scheme on the study plan**:
- Admin → **Study plan** → each week now has **📝 Marking scheme**: a Drive link, an uploaded file, typed answers,
  or any of these. It is saved separately from the public study plan.
- **Students see it only when earned:** on their study plan, under their mark, but only after they sent that week's
  paper **and** sir sent their mark. The Firestore rules check this. Students who have not sent the paper, are still
  waiting for a mark, or are in the other batch cannot open it.
- The scheme moves with its lesson when weeks are moved up or down, or when a week is removed.
- **AI marking** reads the same scheme. The separate "Marking schemes" panel in Weekly marks is gone, and
  ⚙ AI settings has only the model, common instructions and Test the connection.
- **Test the connection** now asks Claude whether the key is accepted. It is free and uses no credits. When there
  are no credits, marking says so plainly.
- **Firestore rules changed** (`schemes`). **Apps Script changed** (key check, no-credit message).

**5.17.0** (14 Dec 2026) — **Notifications to students one by one**:
- Admin → Notifications → Send an announcement now has **…and/or choose students one by one**: every
  student, listed by batch, with a search by name or student number. Tick as many as you like, with or without groups.
- A chosen student gets it on **their own phone topic**: the private one they made in 🔔 Alerts, now called
  "📝 Just for me" (marks and sir's messages). They also get it in 🔔 Alerts on the site.
- The list shows **📱 phone** (gets it on the phone) or **🌐 site only** (has not turned on phone notifications).
  After sending, sir is told who got it on the site only.
- No rules change.

**5.16.0** (14 Dec 2026) — **AI marking with Claude** (weekly papers and checkpoints):
- **Marking scheme** for each week's paper and each checkpoint: type it, add PDFs or photos of it, or both.
- **🤖 Mark with AI** on a paper (or **Mark all waiting**). The Drive-upload Apps Script sends the student's answer
  sheet and the scheme to Claude. It uses the Message Batches API at half price and usually takes a few minutes.
- **Sir approves.** Claude's marks and a short note fill the boxes, with question-by-question reasons and
  "⚠ please check". Sir changes anything and presses Send. **Nothing reaches the student before that.**
- **Checkpoints:** Claude gives MCQ /50, Structured /40 and Essay /60; the final mark is worked out as before.
- **Sir uploads a paper:** 📎 Upload paper replaces a link that will not open. ➕ Add a paper for a student
  covers a paper given by hand. On checkpoints, 📎 Upload answer sheet adds Part A, B or C.
- The Claude key stays in the Apps Script (Script Properties); it is never on the website. Model: Claude Opus 5.5,
  or Claude Sonnet 5.5 (cheaper). The bar shows the last 30 days' cost.
- **Firestore rules changed** (aiScheme, aimark; sir may add a submission or an answer sheet for a student).
- **Apps Script changed** (`cp/drive-upload.gs.txt`): paste the new code, add `ANTHROPIC_API_KEY`, deploy a new version.

**5.15.0** (12 Dec 2026) — **Checkpoint results students can see**:
- **Why some students saw nothing:** the checkpoint page and the study plan only listed papers that were
  published *and* meant for the student's class. A paper given by hand (never published), or a student from
  another class, had the marks saved but nowhere to show them. Now **every checkpoint the student has a result
  for** is listed.
- **"Your marks are out" window:** opens once per result on the class page, the study plan or the checkpoint page,
  even while the page is open. It shows the total, %, place, badge, coins, MCQ / Structured / Essay and the
  final mark, sir's note, and **Open my marked paper**. Confetti for a badge or a top-3 place.
- Opens once on any device (kept in `journey/{code}.cpSeen`). If sir changes the marks or adds the paper later,
  it opens again as "Your marks were updated".
- **Kept for later:** the checkpoint page lists every result ("✓ Marks out · 69%"), with the full breakdown
  and the marked paper. My Marks on the study plan has a **My marked paper** link next to each.

**5.14.2** (10 Dec 2026) — **Mark a sheet again**:
- Admin → Weekly marks → **Show ones I have marked** → **Mark again** on any sheet puts it back in the
  waiting list, so the right mark can be sent. The mark the student sees now stays until the new one is sent.
- Fixes sheets that stayed "marked" after their mark was removed with the older Remove.

**5.14.1** (10 Dec 2026) — **Take back a mark sent by mistake**:
- Admin → Weekly marks → pick the student → **Remove** next to the week. The mark and its coins go away.
- The student's answer sheet for that week goes back to **waiting to be marked**, so it can be marked again.
- Sir is asked whether to send a phone note: "That mark was sent by mistake — sir will send the right one soon."
- **Edit** is still there for when only the number is wrong.

**5.14.0** (10 Dec 2026) — **Notifications by group**:
- **Six choices when sending:** English Medium Live, English Medium Private, English Medium All (Live + Private),
  and the same three for Sinhala Medium (and 2028 A/L). Tick one or more; ticking **All** covers Live and Private.
  The number of students in each group is shown next to it.
- **Each group has its own Class news topic** (AL-27.live, AL-27.solo, AL-27.rec, AL-27.other). A student's
  🔔 Alerts window shows only their own group's topic, and only the notices meant for them.
- **All** also reaches recorded-class students and students who have not chosen a class type, and the old
  one-per-batch topic, so students who added that before still get "All" messages. Their window tells them to
  swap it for the new one.
- **Class reminders** have a "who" choice: Live, Private or All students (default Live).
- **Firestore rules changed** (alertTopics): a student reads only their own group's topic.

**5.13.0** (10 Dec 2026) — **Q&A Hall: a real lesson, credits, and a brighter hall**:
- **Teaches like a teacher:** sir explains with a real example, then asks the student a **quick question**
  in the middle (tap an answer). Right → praise and confetti 🎉; wrong → sir explains the right one.
- **"Is that clear?"** — *Not clear* makes sir explain again **more simply**, with a different everyday
  example (twice at most). Then a **practice question** (A/L MCQ style) with feedback.
- Only the student who asked can tap; everyone in the hall sees the questions and the answers.
- **Question credits** (desk → Zoom → Q&A Hall → Paid questions): free questions for every student
  (3 by default) plus credits sir adds when a student pays; the price text is shown to students.
  One lesson (with the simpler explanation and the practice question) uses one credit; a failed answer
  uses none. Off by default.
- **A brighter hall:** red velvet curtains around the board, colourful ICT banners, coloured stage
  lights with soft beams, LED strips along every row, a glowing sign, a starry ceiling, plants and a
  warmer question box.
- **Needs:** republish the **Realtime Database rules** (new `qa/ix`, `qa/used`, `qa/paid`).

**5.12.3** (9 Dec 2026) — **Q&A Hall: fewer "busy" answers**:
- When Google's free Gemini says it is overloaded or a model's free limit is used, the AI sir waits a
  moment and asks again, then tries the next Gemini model (flash-lite and others). Only when every
  model is busy does the student see "busy".
- The desk's test message says the set-up is fine when Google is only busy.
- No rule changes.

**5.12.2** (9 Dec 2026) — **Q&A Hall: current Gemini model**:
- Google retired the Gemini 2.x models the AI sir used. It now tries **gemini-3.8-flash** first, then
  *gemini-flash-latest*, and when Google says a model is retired, it tries the replacement named in
  that message by itself.
- If no model answers, the message says so (and sir can type a model on the desk) instead of
  "not switched on".
- No rule changes.

**5.12.1** (9 Dec 2026) — **Q&A Hall: App Check with Fraud Defense**:
- Firebase now registers web apps with **Google Cloud Fraud Defense** (formerly reCAPTCHA Enterprise);
  classic reCAPTCHA v3 is deprecated there. The AI sir now uses the Fraud Defense site key by default
  (desk: *Kind of key*), with v3 still possible.
- The page waits for a real App Check token before the first question (it used to send a placeholder
  while reCAPTCHA was still loading, and Firebase refused it), and retries once on an App Check error.
- Desk steps updated: where to find the Fraud Defense site key.
- No rule changes.

**5.12.0** (9 Dec 2026) — **Q&A Hall: App Check for the AI sir**:
- Firebase now checks that questions to Gemini come from this website (App Check), and enforces it for
  AI Logic from 21 Jan 2027. Without it the hall shows *Firebase App Check token is invalid*.
- Sir's desk → Zoom → Q&A Hall: a box for the **reCAPTCHA v3 site key**, with the steps. The page then
  gets an App Check token with reCAPTCHA (invisible to students) and sends it with every question.
- Clear messages when the key is missing or Firebase does not accept it.
- **Needs (once):** a reCAPTCHA v3 key (google.com/recaptcha/admin, domains eictonline.com and
  ushitha27031.github.io): site key on the desk, secret key in Firebase → App Check → eict-site.
- No rule changes.

**5.11.2** (9 Dec 2026) — **Q&A Hall: answers even when Gemini rejects the format**:
- If Gemini rejects the board's answer format (or its reply is not clean), the same model is asked
  again with the format described in words, and the reply is read even with extra text around it.
- "Something went wrong" now shows the reason in brackets, and the error is listed under
  *What students asked lately* on sir's desk (with ⚠).
- No rule changes.

**5.11.1** (9 Dec 2026) — **Q&A Hall: clearer messages**:
- If the Realtime Database rules are older than the site, the hall says "sir needs to update the
  database rules" instead of "check your internet", and the AI sir still answers.
- The desk's **Ask the AI sir** explains each result (could not load the AI module, refused, cut short…).
- No rule changes.

**5.11.0** (9 Dec 2026) — **Q&A Hall: free AI sir (Gemini)**:
- The AI sir answers with **Google Gemini through Firebase AI Logic**: free, no API key in the site,
  no Apps Script server, and it works when sir is offline. Same board answers: notes, diagrams,
  a funny example, the student's chosen voice, first come first served.
- Only the question and the language go to the AI, never a name. If a Gemini model is retired,
  the next one is tried.
- **Sir's desk → Zoom → Q&A Hall**: choose *Gemini (free)* or *Claude (class server)*, questions per
  student per day (20), a model name if needed, **Ask the AI sir** test with clear set-up messages,
  and **What students asked lately**.
- Clear messages for students when the free limit is used up or the AI is not switched on.
- **Needs:** Firebase console → AI Logic → Get started → **Gemini Developer API** (once), and
  republish the **Realtime Database rules** (new `qa/count`, `qa/log`).

**5.10.1** (9 Dec 2026) — **Checkpoint: marks for papers given by hand, nothing for the student to do**:
- A student in a sitting who gave you the paper by hand is under **⏳ No answer yet**. Enter the marks,
  **📎 Upload marked sheet**, **📨 Send**. The card now says so; the student does nothing.
- Sent like that, it is kept as *handed in on paper*.
- A student without a student number is flagged on the card and the send stops with a clear message
  (marks are kept against the number, so they could not reach the student).
- No rule changes.

**5.10.0** (9 Dec 2026) — **Checkpoint papers handed in by hand**:
- Answer sheets → **📝 Add papers handed in by hand**: search and tick the students who gave you the
  paper itself, then **Add to the list**. They go to **📥 To mark** with **📄 ON PAPER**, even if
  they were not in a sitting.
- Enter MCQ, Structured and Essay as usual, then **📎 Upload marked paper**: a PDF, or photos of
  each page (they are put into one PDF, in order). It goes to your Drive → Marked sheets.
- **Send** works like any other sheet: one ranking with everyone, and the student sees the marks
  and **See your marked answer sheet**.
- **✕ Not handed in** takes a student off the list if they were added by mistake.
- No rule changes.

**5.9.0** (9 Dec 2026) — **Checkpoint marks the A/L way**:
- Sir enters three marks: **MCQ /50**, **Structured /40**, **Essay /60**.
  Final mark = MCQ + (Structured + Essay) ÷ 2 = **out of 100**. The total updates as you type.
- Ranking shows MCQ, Structured, Essay, (S+E) ÷ 2 and the total.
- Students see each part and how the final mark was worked out.
- Every two-part paper uses this by default (new and existing). **Edit details → How the final mark is
  made** can change the 50 / 40 / 60, or go back to *Add the two parts*.
- Marks sent before this change are scaled to /100 (MCQ /100 → /50, Part B /100 → /50) and marked
  "old marking". Press **Change** to enter Structured and Essay separately.
- No rule changes.

**5.8.2** (8 Dec 2026) — **Checkpoint: no answer sheet goes missing**:
- Sir's list showed only students who were still in a sitting of the paper's batches. A sheet
  from a student taken out of a sitting, moved to another batch, or with no student record was
  saved but not shown. Now **every sheet shows**, with a ⚠ reason, and marks can still be sent.
- The Drive upload takes a file until 5 minutes after the deadline, but the record was refused
  right at the deadline, so a last-minute sheet landed in Drive but not on sir's list. The record
  is now accepted up to **15 minutes late**, and the list shows **⏰ N min late**.
- A link to the Drive folder (EICT Checkpoint Answers) under the list, for anything older.
- The student's message when it is too late now says the file reached sir's Drive.
- **Needs:** publish the new Firestore rules (`firestore-rules.txt`).

**5.8.1** (7 Dec 2026) — **Class recordings in date order**:
- Admin → Class recordings and the students' class pages list recordings by the **date of the
  class**, newest at the top. An old class added late goes to its own place when you press Save.
- **+ Add a recording** starts a new row at the top with today's date.
- Recordings without a date sit at the end. No rule changes.

**5.8.0** (7 Dec 2026) — **Notifications to students** (free ntfy app):
- Students tap **🔔 Alerts** (class page and study plan), install ntfy and add two topics:
  **My marks** (private) and their batch's **Class news**. A test button checks it works.
- **Marks**: saving a mark sends it to that student's phone (can be set to "your paper is marked"
  without the number). No names in messages.
- **Announcements** from Admin → Notifications to any batches, now or at a set time (up to 3 days
  ahead), with quick starts (class starting now, cancelled, new recording, paper reminder, marks out)
  and a private preview for sir. They also go on the students' notice board.
- **Reminders before class** (e.g. 60 and 10 minutes), Sri Lanka time, booked while Admin is open.
- **Needs:** publish the new Firestore rules (`firestore-rules.txt`).

**5.7.0** (3 Dec 2026) — **Q&A Hall** and the **Hall of Fame fanfare**:
- **Q&A Hall**, a new campus door: a half-circle amphitheatre, five rows rising from the front,
  sir on a low stage with a chalkboard.
- Students ask by typing or by speaking into the phone or laptop mic (English or Sinhala).
- The AI sir (Claude, through the class server) walks to the board, writes the notes and draws
  the diagram step by step, explains each step out loud, then tells a funny example and a recap.
- Each student picks sir's voice and speed, or turns the voice off and reads the captions.
- First come, first served: one question at a time, the queue shows who is next, and the next
  turn starts by itself.
- The server checks the student is approved, keeps a daily limit (20) and saves every question
  in the Google Sheet "EICT Q&A log". The API key stays on the server.
- **Hall of Fame**: walking in plays an award-ceremony fanfare for about 10 seconds, then stops.
  🔊 turns it off.
- **Needs:** republish the Realtime Database rules (new `qa` part); add `ANTHROPIC_API_KEY` to
  the class server and deploy a new version.

**5.6.0** (2 Dec 2026) — Virtual Academy **campus** (open any time from the lobby, on phones too):
- A corridor with doors. The **Classroom** door shows whether class is open.
- **ICT Arcade**: Binary Blaster, Gate Guru, Predict the Output (Python), In the Right Order
  (OSI, TCP/IP, SDLC…), Hex Colour Match, Subnet Sprint. Best scores kept on the device.
- **Mission Room**: study plan wall, Weekly MCQ (Island Quest), Power-Up and weekend paper,
  checkpoint date and countdown, my coins and rank — with buttons to the real pages.
- **Hall of Fame**: red carpet and rope stands, a velvet stage, number 1 on a throne as a gold
  statue, last week's Top 3 on a podium (gold, silver, bronze statues), the leaderboard, and a
  frame for every week's Top 3.
- The classroom has a small **Last week's Top 3** board.
- No new database rules.

**5.5.0** (2 Dec 2026) — Virtual classroom graphics:
- **Characters** rebuilt: shaped bodies, smooth arms and legs, hands with fingers, a bigger face with real
  eyes (iris, pupil, sparkle), ears, brows, nose, blush and a smile; better hair; collars, buttons, pockets,
  pleated skirts that drape when sitting; proper shoes. Each character is a few merged meshes, so a full
  class still runs smoothly.
- **Portraits** in the lobby match the new faces.
- **Room**: turning ceiling fans, curtains, a deep blue wall behind the board, Number Systems and Python
  posters, soft shadows under desks, chairs and people, dust in the sunlight.
- **Computer lab**: every monitor shows code and its output, keyboards have keys, screens glow on the desk.
- Laptops get the full look; phones and tablets get a lighter version automatically.

**5.4.0** (1 Dec 2026) — Virtual classroom:
- **Make your own look**: clothes (trousers, jeans, shorts, skirt, shirt, polo, hoodie, blouse, frock),
  colours, hair style and colour, skin colour, face shape, glasses or not, height and build.
- **Chits** fly to sir as a paper plane. Sir sees them sealed, opens them, answers or declines
  (with a reason). Students see "Sir opened it" / "Answered" / "Sir set this aside".
- **Class chat** for students, and sir's desk can read every class's chat later.
- **Discipline**: Warn, Mute chat (10 min), Move to back, Remove — all kept in a record for sir.
- **Computer lab**: sir switches the classroom to a lab; every desk gets a PC. "My PC" opens
  HTML Studio (live output), Python (with input()), Notepad, Calculator and Paint — on phones too.
- **Phones**: a "More" menu with big buttons, and Classroom (3D) / Focus can be switched on phones.
- Realtime Database rules changed: publish `vclass/database.rules.json` again.

**5.3.0** (1 Dec 2026) — Virtual classroom sound: the lecture plays muted first, then the sound
comes on after "Join lecture"; a gold "Tap for sound" button if the browser blocks it.

**5.2.0** (27 Nov 2026) — Admin → Students: "Change class / medium" for each student
(e.g. English medium → Sinhala medium). Payments, marks and number stay.

**5.1.0** (26 Nov 2026) — Version tab on every page (one number for the whole site).
Checkpoint: exam days typed straight into the form; Thursday/Saturday sittings fix;
MCQ out of 100. Virtual classroom: lecture inside the 3D board, sir can walk in.

**1.5.0** — Live class split into three tabs: Class, Payments, Recordings.
Version number added to every page.

**1.4.0** — Student numbers (EICT-0001). Delivery tracking with WhatsApp
notification. Add and remove students. Recordings of live classes. Zoom link
opened to everyone, tutes still require payment. Larger text in the admin.

**1.3.0** — Student portal: sign-up, Live or Recorded choice, 13 seasons of
episodes, locked seasons, protected video ids.

**1.2.0** — Firebase. Live publishing from the admin, real login, join requests
and slot holds saved.

**1.1.0** — Light and dark themes. Private-line booking. Admin dashboard.

**1.0.0** — Public dashboard: results, comments, batches, countdown.
