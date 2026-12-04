"""Regenerates the fake data in data/*.js and the sample CV PDFs in samples/cv/.
Run: python3 scripts/generate_data.py   (needs: pip install reportlab)
Everything here is invented. Never put real people's data in this repo."""
import json, os, random
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.pdfgen import canvas

random.seed(7)
ROOT = os.path.join(os.path.dirname(__file__), "..")
DATA = os.path.join(ROOT, "data")
CVDIR = os.path.join(ROOT, "samples", "cv")
os.makedirs(DATA, exist_ok=True)
os.makedirs(CVDIR, exist_ok=True)

school = {
    "name": "Sunrise Valley School",
    "city": "Ahmedabad",
    "board": "CBSE",
    "academicYear": "2026-27",
    "today": "2026-11-21",
    "periods": ["P1 8:00", "P2 8:45", "P3 9:30", "P4 10:30", "P5 11:15", "P6 12:00"],
    "days": ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
}

openings = [
    {
        "id": "OP1", "title": "Science Teacher (Classes 6-8)", "subject": "Science", "classes": "6-8",
        "type": "Full-time", "postedOn": "2026-11-02", "status": "Open", "openings": 1,
        "mustHaves": ["B.Sc or M.Sc in a science subject", "B.Ed", "2+ years teaching middle school"],
        "niceToHaves": ["Lab-based / activity-led teaching", "CBSE experience", "Can coordinate the science club"],
        "rubric": [
            {"name": "Subject qualification", "weight": 25, "guide": "Science degree; M.Sc scores higher"},
            {"name": "Teacher training", "weight": 20, "guide": "B.Ed or equivalent; recent CTET is a plus"},
            {"name": "Relevant experience", "weight": 25, "guide": "Years teaching Classes 6-8, ideally CBSE"},
            {"name": "Hands-on teaching", "weight": 15, "guide": "Evidence of labs, projects, activity-based learning"},
            {"name": "Communication", "weight": 15, "guide": "Clarity and warmth in the intro recording or about-me text"},
        ],
    },
    {
        "id": "OP2", "title": "Mathematics Teacher (Classes 9-10)", "subject": "Mathematics", "classes": "9-10",
        "type": "Full-time", "postedOn": "2026-11-10", "status": "Open", "openings": 1,
        "mustHaves": ["B.Sc/M.Sc Mathematics", "B.Ed", "3+ years teaching Classes 9-10"],
        "niceToHaves": ["Board exam results track record", "Olympiad coaching", "Uses GeoGebra / digital tools"],
        "rubric": [
            {"name": "Subject qualification", "weight": 25, "guide": "Maths degree; M.Sc scores higher"},
            {"name": "Teacher training", "weight": 15, "guide": "B.Ed or equivalent"},
            {"name": "Board-class experience", "weight": 30, "guide": "Years teaching Classes 9-10 and board results"},
            {"name": "Extras", "weight": 15, "guide": "Olympiad, remedial programmes, digital tools"},
            {"name": "Communication", "weight": 15, "guide": "Clarity and warmth in the intro recording or about-me text"},
        ],
    },
]

# ---------------- staff + timetable (for the panel scheduler) ----------------
staff = [
    {"id": "S01", "name": "Dr. Meera Iyer", "role": "Principal", "subject": None},
    {"id": "S02", "name": "Rakesh Shah", "role": "Vice Principal", "subject": "Mathematics"},
    {"id": "S03", "name": "Anjali Desai", "role": "HOD Science", "subject": "Science"},
    {"id": "S04", "name": "Farhan Khan", "role": "HOD Mathematics", "subject": "Mathematics"},
    {"id": "S05", "name": "Priya Nair", "role": "Teacher", "subject": "Science"},
    {"id": "S06", "name": "Kunal Mehta", "role": "Teacher", "subject": "Science"},
    {"id": "S07", "name": "Sneha Kulkarni", "role": "Teacher", "subject": "Mathematics"},
    {"id": "S08", "name": "Vikram Rao", "role": "Teacher", "subject": "English"},
    {"id": "S09", "name": "Pooja Trivedi", "role": "Teacher", "subject": "Social Science"},
    {"id": "S10", "name": "Harsh Patel", "role": "Admin Officer", "subject": None},
]
for s in staff:
    s["phone"] = f"98{random.randint(10000000, 99999999)}"
    s["email"] = s["name"].lower().replace("dr. ", "").replace(" ", ".") + "@sunrisevalley.example"
    busy_per_day = {"Principal": 2, "Vice Principal": 3, "Admin Officer": 0}.get(s["role"], 4 if s["role"].startswith("HOD") else 5)
    # timetable[day] = list of 6 values: class id it teaches, or null if free
    tt = {}
    for d in school["days"]:
        slots = [None] * 6
        n = busy_per_day if d != "Sat" else min(busy_per_day, 3)
        for p in random.sample(range(6), n):
            slots[p] = random.choice(["6A", "6B", "7A", "7B", "8A", "8B", "9A", "9B", "10A", "10B"]) if s["subject"] else "Admin"
        tt[d] = slots
    s["timetable"] = tt

# ---------------- candidates ----------------
profiles = [
    # name, opening, degree, bed, years, current school, board, highlights, stage, about
    ("Ritika Sharma", "OP1", "M.Sc Chemistry, Gujarat University (2016)", True, 6, "Green Meadows School, Ahmedabad", "CBSE",
     ["Runs a weekly hands-on science lab for Classes 6-8", "Coordinated district science fair; 3 student projects selected at state level", "CTET qualified (2019)"],
     "Interview", "I love turning the lab into a playground. My students build circuits and grow crystals before they ever see a formula."),
    ("Aman Verma", "OP1", "B.Sc Physics, MS University Baroda (2019)", True, 3, "St. Xavier's Primary Wing, Vadodara", "GSEB",
     ["Teaches Science to Classes 6-7", "Built low-cost demo kits from recycled material", "Moving to Ahmedabad in December"],
     "Shortlisted", "I teach science with everyday objects. I am relocating to Ahmedabad and looking for a CBSE school."),
    ("Neha Joshi", "OP1", "B.Sc Biology, Mumbai University (2012)", False, 9, "Tutor (self-employed), Ahmedabad", "Mixed",
     ["Private tuition for Classes 6-10 since 2015", "Taught at Bright Future Academy 2012-2015", "Career break 2019-2021 (family)"],
     "Applied", "After a break for family I have been tutoring. I want to return to a classroom full-time."),
    ("Siddharth Iyer", "OP1", "M.Sc Physics, IIT Gandhinagar (2021)", False, 1, "Research Assistant, PRL Ahmedabad", "-",
     ["Physics research background, 2 papers", "Volunteers teaching at a weekend STEM club", "Planning to start B.Ed in 2027"],
     "Applied", "I want to move from research into teaching and make physics feel less scary for younger students."),
    ("Farzana Shaikh", "OP1", "B.Sc Chemistry, Gujarat University (2014)", True, 8, "Delhi Public School (Middle Wing), Gandhinagar", "CBSE",
     ["Science teacher for Classes 6-8 for 8 years", "Mentor for new teachers in the science department", "Trained in inquiry-based learning (CBSE workshop 2023)"],
     "Demo lesson", "I enjoy mentoring young teachers and designing inquiry-based lessons that follow the NCERT syllabus closely."),
    ("Rahul Bhatt", "OP1", "B.Sc Zoology, Saurashtra University (2018)", True, 4, "Shanti Vidya Mandir, Rajkot", "GSEB",
     ["Teaches Science and EVS to Classes 5-7", "Runs the school garden project", "Fluent in Gujarati, Hindi, English"],
     "Rejected", "I bring nature into the classroom through our school garden."),
    ("Kavita Menon", "OP2", "M.Sc Mathematics, University of Kerala (2010)", True, 12, "Kendriya Vidyalaya, Ahmedabad Cantt", "CBSE",
     ["Teaches Mathematics to Classes 9-10 for 10 years", "Board results: class average 86% (2025)", "Olympiad coach - 4 RMO qualifiers"],
     "Interview", "Board classes are my comfort zone. I focus on concepts first and practice second."),
    ("Jay Patel", "OP2", "B.Sc Mathematics, Gujarat University (2020)", True, 3, "Udgam Learning Centre, Ahmedabad", "CBSE",
     ["Teaches Mathematics to Classes 8-10", "Uses GeoGebra and Desmos in every unit", "Runs a remedial maths programme"],
     "Shortlisted", "I use visual tools so that algebra and geometry stop being scary."),
    ("Ishita Ghosh", "OP2", "M.Sc Applied Mathematics, Jadavpur University (2015)", True, 7, "Calcutta International School", "ICSE",
     ["ICSE Mathematics, Classes 8-10", "Board results: 92% class average (2024)", "Relocating to Ahmedabad (spouse transfer)"],
     "Applied", "Moving to Ahmedabad with my family and keen to work with a CBSE school."),
    ("Mohit Agarwal", "OP2", "B.Tech Mechanical, Nirma University (2017)", False, 2, "Coaching institute, Ahmedabad", "-",
     ["JEE foundation coaching for Classes 9-10", "Corporate job 2017-2023", "Strong problem-solving, new to school teaching"],
     "Applied", "I left engineering to teach. I coach JEE foundation batches and want a school role."),
    ("Bhavna Pandya", "OP2", "B.Sc Mathematics, HNG University (2008)", True, 15, "Government Higher Secondary School, Patan", "GSEB",
     ["Mathematics for Classes 9-12, 15 years", "District award for best teacher (2022)", "Prefers Gujarati-medium instruction"],
     "Offer", "Fifteen years of teaching board classes. I am looking for a new challenge in a city school."),
    ("Arjun Reddy", "OP2", "M.Sc Mathematics, University of Hyderabad (2019)", True, 4, "Oakridge International, Hyderabad", "CBSE",
     ["Mathematics for Classes 9-10", "Built a question bank of 1,200 board-style problems", "Interested in leading the maths club"],
     "Applied", "I like structured practice and building good question banks."),
]

stage_dates = {"Applied": 3, "Shortlisted": 8, "Demo lesson": 12, "Interview": 14, "Offer": 18, "Rejected": 9}
candidates = []
cv_for = {0, 2, 3, 6, 7, 9}  # seed candidates that come with a CV file
for i, (name, op, degree, bed, yrs, school_name, board, highlights, stage, about) in enumerate(profiles):
    cid = f"C{101 + i}"
    first = name.split()[0].lower()
    applied = f"2026-11-{max(3, 21 - stage_dates[stage] - random.randint(0, 3)):02d}"
    c = {
        "id": cid, "openingId": op, "name": name,
        "email": f"{first}.{name.split()[-1].lower()}@mail.example",
        "phone": f"9{random.randint(100000000, 999999999)}",
        "experienceYears": yrs, "currentSchool": school_name, "qualification": degree, "bEd": bed,
        "aboutMe": about, "transcript": "",
        "stage": stage, "appliedOn": applied, "source": random.choice(["Website", "Referral", "LinkedIn", "Naukri", "Walk-in"]),
        "cv": None, "recording": None, "notes": [], "ai": {},
    }
    if i in cv_for:
        fname = f"{cid}-{first}.pdf"
        c["cv"] = {"name": fname, "kind": "static", "path": f"samples/cv/{fname}"}
    candidates.append((c, degree, bed, yrs, school_name, board, highlights))


def write_cv(path, name, email, phone, degree, bed, yrs, school_name, board, highlights, subject):
    pdf = canvas.Canvas(path, pagesize=A4)
    w, h = A4
    y = h - 25 * mm
    pdf.setFont("Helvetica-Bold", 20); pdf.drawString(20 * mm, y, name); y -= 8 * mm
    pdf.setFont("Helvetica", 10); pdf.drawString(20 * mm, y, f"{email}  |  +91 {phone}  |  Ahmedabad"); y -= 12 * mm

    def section(title):
        nonlocal y
        pdf.setFont("Helvetica-Bold", 12); pdf.drawString(20 * mm, y, title.upper()); y -= 2 * mm
        pdf.line(20 * mm, y, w - 20 * mm, y); y -= 6 * mm
        pdf.setFont("Helvetica", 10.5)

    def line(text, indent=0):
        nonlocal y
        pdf.drawString((20 + indent) * mm, y, text); y -= 5.5 * mm

    section("Profile")
    line(f"{subject} teacher with {yrs} year{'s' if yrs != 1 else ''} of experience. Currently at {school_name} ({board}).")
    y -= 3 * mm
    section("Education")
    line(degree)
    line("B.Ed, Gujarat University" if bed else "B.Ed: not yet completed")
    y -= 3 * mm
    section("Experience")
    line(f"{school_name}  -  {yrs} yrs")
    for hl in highlights:
        line("- " + hl, 4)
    y -= 3 * mm
    section("Skills")
    line("Lesson planning, classroom management, parent communication, Google Classroom, MS Office")
    line("Languages: English, Hindi, Gujarati")
    y -= 3 * mm
    section("References")
    line("Available on request")
    pdf.showPage(); pdf.save()


subjects = {"OP1": "Science", "OP2": "Mathematics"}
out = []
for c, degree, bed, yrs, school_name, board, highlights in candidates:
    if c["cv"]:
        write_cv(os.path.join(CVDIR, c["cv"]["name"]), c["name"], c["email"], c["phone"], degree, bed, yrs, school_name, board, highlights, subjects[c["openingId"]])
    out.append(c)

# Extra CVs for workshop participants to upload through the apply form
extra = [
    ("Tanvi Kapoor", "Science", "M.Sc Biotechnology, Nirma University (2017)", True, 5, "Anand Niketan, Ahmedabad", "CBSE",
     ["Science for Classes 6-8; class teacher of 7B", "Started an eco-club that cut school plastic use by 40%", "CTET qualified (2018)"]),
    ("Devansh Trivedi", "Science", "B.Sc Physics, Gujarat University (2022)", False, 1, "Teach For India Fellow, Pune", "State board",
     ["Two-year fellowship teaching Classes 5-7", "Designed activity-based science units", "B.Ed admission confirmed for 2027"]),
    ("Sana Mirza", "Mathematics", "M.Sc Mathematics, Aligarh Muslim University (2013)", True, 10, "Delhi Public School, Bopal", "CBSE",
     ["Mathematics for Classes 9-10, 8 years", "Board results: 89% class average (2025)", "Leads the school's Vedic maths club"]),
    ("Karan Malhotra", "Mathematics", "B.Com, Delhi University (2016)", False, 4, "Online tutor (freelance)", "-",
     ["Online maths tutoring for Classes 6-10", "No formal B.Ed", "Strong with digital tools and video lessons"]),
]
for i, (name, subj, degree, bed, yrs, school_name, board, highlights) in enumerate(extra):
    first = name.split()[0].lower()
    write_cv(os.path.join(CVDIR, f"upload-{i+1}-{first}.pdf"), name, f"{first}@mail.example",
             f"9{random.randint(100000000, 999999999)}", degree, bed, yrs, school_name, board, highlights, subj)

files = {"school": school, "openings": openings, "staff": staff, "candidates": out}
for k, v in files.items():
    with open(os.path.join(DATA, f"{k}.js"), "w") as fh:
        fh.write("// Fake data - generated by scripts/generate_data.py. Do not put real data here.\n")
        fh.write(f"window.SCHOOL_DATA = window.SCHOOL_DATA || {{}};\nwindow.SCHOOL_DATA.{k} = ")
        json.dump(v, fh, indent=1, ensure_ascii=False)
        fh.write(";\n")
print("candidates", len(out), "cv files", len(os.listdir(CVDIR)))
