import sys;sys.argv=sys.argv[:1]
from build import *
import os,datetime
HERE=os.path.dirname(os.path.abspath(__file__));os.chdir(HERE);OUT=HERE+"/out";os.makedirs(OUT,exist_ok=True)
OFF_EN={"ma7","ma8","sc8","ec9"}   # English titles printed by CDC as well
miss=[
 ("0","Early childhood: activities, outcomes and themes","The official 2077 BS curriculum PDF is a scan with no readable text, and the 2082 BS revision page shows no file. Only the learning areas are listed."),
 ("3","Hamro Serophero: first theme and most lessons","The contents page of the PDF could not be read. Themes came from headings inside the book."),
 ("8","Nepali","The only copy found is a scan with no readable text."),
 ("1-8","Mother tongue / local subject","Books and curricula differ by language and municipality. The CDC lists several mother-tongue books; none were read."),
 ("9","Other optional subjects","History, geography, population, environment, health, education and others were not read. Optional Mathematics, Computer Science, Accountancy and Economics are in."),
 ("10","Optional Mathematics, Accountancy, Economics and other optional subjects","Not read. Only Computer Science is in."),
 ("9-12","Other technical streams","Civil, Plant Science, Animal Science and others are known by name only. Computer and Electrical Engineering are in for Grades 9 and 10."),
 ("11","Accounting","Only an old, replaced syllabus was found, so it was left out."),
 ("11","Economics","No readable syllabus found."),
 ("11-12","More than 60 other optional subjects","Known by name and code only, for example hotel management, law, sociology and music. The list is at https://www.collegenp.com/article/new-curriculum-of-class-11-and-12-all-subjects/"),
 ("11-12","Official check of English, Nepali, Social Studies, Business, Accounting and Economics","These chapter lists come from education websites, not from the CDC, and are marked To check."),
 ("1-12","Sanskrit, Gumba and Madrasa streams","Listed on the CDC site, not read."),
 ("1-12","Nepali titles for lists read from English documents","English at every grade, Computer Science, the technical stream and most Grade 11 and 12 subjects have English titles only."),
 ("1-12","A second read against the printed books","Titles were copied from the PDFs by software and may hold small spelling errors."),
 ("1-12","Learning outcomes","This database holds chapter and topic titles only. The curriculum documents also list learning outcomes, which are not in yet."),
]
SRC="textbook contents page";books.sort(key=lambda b:b["grade"])
out=[]
for b in books:
  so=S[b["source"]];eng=b["font"]=="english"
  nt=("translation" if any(c["ne"] for c in b["chapters"]) else "none") if eng else "source"
  et="source" if eng or b["source"] in OFF_EN else "translation"
  if b["source"]=="sc8": et="source"
  ch=[]
  for c in b["chapters"]:
    ch.append(dict(id=c["id"],number=c["number"],title=dict(ne=c["ne"],en=c["en"]),**({"form":c["genre"]} if c["genre"] else {}),page=c["page"],hours=c["hours"],topics=[dict(id=t["id"],number=t["number"],title=dict(ne=t["ne"],en=t["en"])) for t in c["topics"]]))
  out.append(dict(id=b["id"],grade=b["grade"],subject=b["subject"],title=b["title"],status=b["status"],curriculum=b["curriculum"],source=b["source"],hoursSource=b["hoursSource"],titleOrigin=dict(ne=nt,en=et),chapters=ch))
meta=dict(name="Nepal curriculum database",generated="2026-12-25",
 statuses=dict(official="Read from a document on the Curriculum Development Centre (CDC) site",mirror="Read from a CDC document hosted on another website",check="From an education website, or incomplete. Check against the CDC document before use"),
 grades="0 is early childhood",titleOrigin="source: printed in the source. translation: written by Claude, needs a fluent check. none: the source is English only",
 note="A draft replacement national curriculum framework was reported in December 2026. It was not approved and had no start date, so every entry follows the curriculum named beside it.")
used={b["source"] for b in books}|{b["hoursSource"] for b in books if b["hoursSource"]}
data=dict(meta=meta,sources={k:v for k,v in S.items() if k in used},missing=[dict(grades=g,what=w,why=y) for g,w,y in miss],subjects=out)
json.dump(data,open(OUT+"/curriculum.json","w",encoding="utf8"),ensure_ascii=False,indent=1)
json.dump(data,open(OUT+"/data.json","w",encoding="utf8"),ensure_ascii=False,separators=(",",":"))
with open(OUT+"/curriculum.csv","w",encoding="utf-8-sig",newline="") as f:
  w=csv.writer(f);w.writerow("id grade subject level chapter_number topic_number title_ne title_en page hours status nepali_title_from english_title_from curriculum source_title source_edition source_url source_file".split())
  for b in out:
    so=S[b["source"]];tail=[b["status"],b["titleOrigin"]["ne"],b["titleOrigin"]["en"],b["curriculum"],so["title"],so["edition"],so["url"],so["file"]]
    for c in b["chapters"]:
      w.writerow([c["id"],b["grade"],b["title"]["en"],"chapter",c["number"],"",c["title"]["ne"],c["title"]["en"],c["page"],c["hours"]]+tail)
      for t in c["topics"]: w.writerow([t["id"],b["grade"],b["title"]["en"],"topic",c["number"],t["number"],t["title"]["ne"],t["title"]["en"],"",""]+tail)
n=0
for b in out:
  if not all(x["title"]["ne"] and x["title"]["en"] for c in b["chapters"] for x in [c]+c["topics"]): continue
  so=S[b["source"]];p=f"{OUT}/app-format/grade-{b['grade']}";os.makedirs(p,exist_ok=True);n+=1
  json.dump(dict(grade=b["grade"],subject=b["subject"],title=b["title"],status="official" if b["status"]=="official" else "provisional",source=f"{so['title']} ({so['edition']}), {so['url']}" if so["edition"] else f"{so['title']}, {so['url']}",
   chapters=[dict(id=c["id"],title=c["title"],topics=[dict(id=t["id"],title=t["title"]) for t in c["topics"]]) for c in b["chapters"]]),open(f"{p}/{b['subject']}.json","w",encoding="utf8"),ensure_ascii=False,indent=2)
C=collections.Counter()
for b in out:
  C[b["status"]]+=1;C["ch"]+=len(b["chapters"]);C["t"]+=sum(len(c["topics"]) for c in b["chapters"]);C["ch_"+b["status"]]+=len(b["chapters"])
  noen=[x["id"] for c in b["chapters"] for x in [c]+c["topics"] if not x["title"]["en"]]
  if noen: print("no English",b["id"],noen[:5])
  none=sum(1 for c in b["chapters"] for x in [c]+c["topics"] if not x["title"]["ne"])
  if none: print("no Nepali",b["id"],none,end="; ")
print();print(len(out),dict(C),"app files",n)
site=HERE+"/site/";os.makedirs(site,exist_ok=True);d=lambda x:json.dumps(x,ensure_ascii=False,separators=(",",":"))
open(site+"subjects.json","w",encoding="utf8").write("[\n"+",\n".join(d(b) for b in out)+"\n]\n")
open(site+"info.json","w",encoding="utf8").write(json.dumps({k:data[k] for k in("meta","sources","missing")},ensure_ascii=False,indent=1))
os.remove(OUT+"/data.json")
