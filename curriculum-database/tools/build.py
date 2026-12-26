import re,json,csv,collections,sys,unicodedata
from preeti import conv
G="https://giwmscdnone.gov.np/media/pdf_upload/";E="https://media.edusanjal.com/u/";P="https://moecdc.gov.np/content/";D="https://drmathnp.com/wp-content/uploads/"
T="Contents page of the CDC textbook"
S={}
def s(k,title,url,ed,level,cur,note=""): S[k]=dict(id=k,title=title,url=url,edition=ed,level=level,curriculum=cur,note=note)
B1="Basic level curriculum, Grades 1-3 (2076 BS)";B4="Basic level curriculum, Grades 4-5 (2078 BS)";B6="Basic level curriculum, Grades 6-8 (2077 BS)";S9="Secondary curriculum, Grades 9-10 (2078 BS)";H="Secondary curriculum, Grades 11-12 (2076 BS)"
for k,t,u,e in [
 ("np1","Mero Nepali, Grade 1",P+"8/my-nepali-class-1--2076-/","2076 BS"),("ma1","Mero Ganit, Grade 1",P+"149/my-maths-class-1--2076-/","2076 BS"),("se1","Hamro Serophero, Grade 1",P+"146/our-sefofero-class-1--2076-/","2076 BS"),("en1","My English, Grade 1",P+"150/my-english-class-1--/","2078 BS"),
 ("np2","Mero Nepali, Grade 2",P+"145/my-nepali-class-2--2078-/","2078 BS"),("ma2","Mero Ganit, Grade 2",P+"143/my-math-class-2/","2078 BS"),("se2","Hamro Serophero, Grade 2",P+"140/our-safofero-class-2--2080-/","2080 BS listing"),("en2","My English, Grade 2",P+"144/my-english-class-2--2078-/","2078 BS"),
 ("np3","Mero Nepali, Grade 3",P+"698/my-nepali-class-3--2078-/","2078 BS"),("ma3","Mero Ganit, Grade 3",P+"696/my-math-class-3--2078--/","2078 BS"),("en3","My English, Grade 3",P+"697/my-english-class-3--2078-/","2078 BS")]:
 s(k,t,u,e,"official",B1)
S["se1"]["note"]="The book prints one flat list. The split into 10 themes follows the page numbers and the Grade 2 themes."
S["se2"]["note"]="The printed page ranges of themes 5 and 6 overlap in the book's own contents list."
s("se3","Hamro Serophero, Grade 3","https://moecdc.gov.np/category/textbook--g-/?page=4","2078 BS","check",B1,"No contents list was readable. Themes come from headings inside the book. The first theme and most lessons are missing.")
def g(k,t,f,e,c,lv="official",n=""): s(k,t,(f if f.startswith("http") else G+f),e,lv,c,n)
g("np4","Nepali, Grade 4","my%20nepali%204_hmvu8hd.pdf","2079 BS",B4);g("ma4","Ganit, Grade 4","my%20math%204_oxm1wxn.pdf","2079 BS",B4);g("sc4","Science and Technology, Grade 4","science%204_qczmo4f.pdf","2079 BS",B4)
g("so4","Social Studies and Human Values, Grade 4",E+"grade-4-social-studies.pdf","2079 BS",B4,"mirror");g("hp4","Health, Physical and Creative Arts, Grade 4","hpc4%20-%20Copy_apuzafd.pdf","2082 BS",B4)
L5="https://moecdc.gov.np/category/textbook--g-/?page=";
for k,t,p,e,c in [("np5","Nepali, Grade 5",5,"2080 BS",B4),("ma5e","Mathematics, Grade 5 (CDC English edition)",6,"2023 AD",B4),("sc5","Science and Technology, Grade 5",6,"2080 BS",B4),("so5","Social Studies and Human Values, Grade 5",6,"2080 BS",B4),("hp5","Health, Physical and Creative Arts, Grade 5",6,"2082 BS",B4),
 ("np6","Nepali, Grade 6",7,"2082 BS",B6),("ma6","Ganit, Grade 6",7,"2078 BS",B6),("sc6","Science and Technology, Grade 6",7,"2078 BS",B6),("so6","Social Studies and Human Values, Grade 6",8,"2082 BS",B6),("hp6","Health, Physical and Creative Arts, Grade 6",8,"2078 BS",B6),
 ("np7","Nepali, Grade 7",9,"2082 BS",B6),("ma7","Ganit, Grade 7",9,"2079 BS",B6),("sc7","Science and Technology, Grade 7",9,"2082 BS",B6),
 ("np9","Nepali, Grade 9",13,"2082 BS",S9),("ma9","Ganit, Grade 9",13,"2081 BS",S9),("om9","Optional Mathematics, Grade 9 (CDC English edition)",13,"2082 BS",S9),("sc9","Science and Technology, Grade 9",14,"2082 BS",S9),("cs9","Computer Science, Grade 9",14,"2081 BS",S9),("ac9","Office Management and Accountancy, Grade 9",14,"2082 BS",S9),("ec9","Economics, Grade 9",14,"2081 BS",S9),
 ("np10","Nepali, Grade 10",16,"2082 BS",S9),("ma10","Ganit, Grade 10",17,"2081 BS",S9),("sc10","Science and Technology, Grade 10",17,"2082 BS",S9),("so10","Social Studies, Grade 10",17,"2082 BS",S9),("cs10","Computer Science, Grade 10",17,"2082 BS",S9)]: s(k,t,L5+str(p),e,"official",c)
s("so9","Social Studies, Grade 9",P+"708/social-studies-class-9/","as listed in 2026","official",S9)
for k,t,f,e in [("so7","Social Studies and Human Values, Grade 7","grade-7-social-studies.pdf","2079 BS"),("hp7","Health, Physical and Creative Arts, Grade 7","grade-7-health-and-physical-nepali-version.pdf","2079 BS"),("ma8","Ganit, Grade 8","grade-8-ganit.pdf","2080 BS"),("sc8","Science and Technology, Grade 8","grade-8-bigyan-tatha-prabidhi-part-i.pdf","2080 BS"),("so8","Social Studies and Human Values, Grade 8","grade-8-social-studies.pdf","2080 BS"),("hp8e","Health, Physical and Creative Arts, Grade 8 (CDC English edition)","grade-8-health-and-physical-english-version.pdf","2080 BS")]: s(k,t,E+f,e,"mirror",B6)
S["sc8"]["note"]="The page number printed for chapter 10 looks wrong in the source, so it is left out."
s("cu13","CDC Basic Level Curriculum, Grades 1-3",D+"2023/11/1675748383-3.pdf","2076 BS","mirror",B1)
s("cu45","CDC Basic Level Curriculum, Grades 4-5",D+"2025/10/Basic-Education-Curriculum-2078-Grade-4-5-Compulsory-Subjects.pdf","2078 BS","mirror",B4,"Units are the language functions listed in the curriculum, not textbook chapters.")
s("cu68","CDC English Curriculum, Grades 6-8",D+"2023/10/Nepali-1.pdf","no year shown","mirror",B6,"Units are the language functions listed in the curriculum. Reading titles for Grades 6 and 7 come from the 2025 CDC textbooks.")
s("cu910e","CDC English Curriculum, Grades 9-10",D+"2026/07/English-Syllabus-Grade-9-and-10-2078.pdf","2078 BS","mirror",S9)
s("ph","CDC Secondary Curriculum: Physics","https://cdn.iswori.com.np/pdf/resources/class-11-and-class-12-physics-curriculum-syllabus.pdf","2076 BS","mirror",H,"Topic wording is condensed.")
s("ch","CDC Secondary Curriculum: Chemistry","https://chemistnotes.com/wp-content/uploads/2021/12/Chemistry-Complete-Curriculum-11-12.pdf","2076 BS","mirror",H,"Topic wording is condensed. Hours are left out because the table could not be read reliably.")
g("p3","CDC Secondary Curriculum, Part 3 (optional subjects)","Secondary%20Education%20Curriculum,2076%20Grade%2011-12%20Part%203%20(Optional%20Subject)_va9njcf.pdf","2076 BS",H,"official","Topic wording is condensed.")
g("p5","CDC Secondary Curriculum, Part 5 (optional subjects)","Secondary%20Education%20Curriculum,%202076%20Grade%2011-12%20Part%205%20(Optional%20Subject)_txyddsj.pdf","2076 BS",H,"official","Topic wording is condensed.")
g("cs1112","CDC Computer Science Curriculum, Grades 11-12","Curriculum_11-12_computer%20sciecne_tajazvk.pdf","revised, year not shown",H,"official","Topic wording is condensed.")
TV="Secondary curriculum, technical stream (2078 BS)"
s("tvc","CDC Technical Stream Curriculum: Computer Engineering, Grades 9-10","https://www.moecdc.gov.np/storage/gallery/1674640066.pdf","2078 BS","official",TV,"Each chapter here is a full subject and its topics are the subject's units.")
s("tve","CDC Technical Stream Curriculum: Electrical Engineering, Grades 9-10","https://moecdc.gov.np/storage/gallery/1694337405.pdf","2078 BS","official",TV,"Each chapter here is a full subject and its topics are the subject's units.")
U="Said to follow the 2076 BS curriculum; not checked against it"
for k,t,u in [("tpe11","Class 11 English notes","https://nebplus2notes.com/class-11-english-notes"),("tpe12","Class 12 English notes","https://nebplus2notes.com/class-12/english/"),("tpn11","Class 11 Nepali notes","https://www.enotesnepal.com/neb-notes/class-11-nepali-notes/"),("tpn12","Class 12 Nepali notes","https://nebplus2notes.com/class-12/nepali/"),("tps11","Class 11 Social Studies notes","https://importantedunotes.com/class-11-social-studies-neb-samajik"),("tps12","Class 12 Social syllabus","https://www.nebeducation.com/2025/11/class-12-social-syllabus.html"),("tpb11","Class 11 Business Studies syllabus","https://importantedunotes.com/?p=28172"),("tpb12","Class 12 Business Studies syllabus","https://iswori.com.np/grade-12-business-studies-syllabus-2080/"),("tpa12","Class 12 Accounting syllabus","https://iswori.com.np/grade-12-accounting-ii-syllabus-2080/"),("tpc12","Class 12 Economics syllabus","https://iswori.com.np/class-12-economics-grid-syllabus-2080/")]: s(k,t+" (education website)",u,"","check",U)
s("ecd","Article on the Early Childhood Curriculum 2077","https://www.acharyaramg.com.np/2026/08/blog-post.html","","check","Early Childhood Development curriculum (2077 BS, revised 2082 BS)","Only the learning areas are known. The official PDF is a scan that could not be read.")
# Direct PDF addresses, copied from the CDC textbook listing pages
FILES={'np1': 'https://giwmscdnone.gov.np/media/pdf_upload/%E0%A4%AE%E0%A5%87%E0%A4%B0%E0%A5%8B%20%E0%A4%A8%E0%A5%87%E0%A4%AA%E0%A4%BE%E0%A4%B2%E0%A5%80%20%20%E0%A4%95%E0%A4%95%E0%A5%8D%E0%A4%B7%E0%A4%BE%20%E0%A5%A7-%E0%A5%A8%E0%A5%A6%E0%A5%AD%E0%A5%AC%20-%20Copy_vkavvsb.pdf', 'en1': 'https://giwmscdnone.gov.np/media/pdf_upload/My%20English%20Grade%201-2078_rxsqekn.pdf', 'ma1': 'https://giwmscdnone.gov.np/media/pdf_upload/%E0%A4%AE%E0%A5%87%E0%A4%B0%E0%A5%8B%20%E0%A4%97%E0%A4%A3%E0%A4%BF%E0%A4%A4%20%E0%A4%95%E0%A4%95%E0%A5%8D%E0%A4%B7%E0%A4%BE%20%E0%A5%A7-%E0%A5%A8%E0%A5%A6%E0%A5%AD%E0%A5%AC_elizyir.pdf', 'se1': 'https://giwmscdnone.gov.np/media/pdf_upload/%E0%A4%B9%E0%A4%BE%E0%A4%AE%E0%A5%8D%E0%A4%B0%E0%A5%8B%20%E0%A4%B8%E0%A5%87%E0%A4%AB%E0%A5%8B%E0%A4%AB%E0%A5%87%E0%A4%B0%E0%A5%8B%20%E0%A4%95%E0%A4%95%E0%A5%8D%E0%A4%B7%E0%A4%BE%20%E0%A5%A7_nafsu84.pdf', 'np2': 'https://giwmscdnone.gov.np/media/pdf_upload/%E0%A4%AE%E0%A5%87%E0%A4%B0%E0%A5%8B%20%E0%A4%A8%E0%A5%87%E0%A4%AA%E0%A4%BE%E0%A4%B2%E0%A5%80%20%E0%A4%95%E0%A4%95%E0%A5%8D%E0%A4%B7%E0%A4%BE%20%E0%A5%A8-%E0%A5%A8%E0%A5%A6%E0%A5%AD%E0%A5%AE_mmqokgx.pdf', 'en2': 'https://giwmscdnone.gov.np/media/pdf_upload/My%20English%20Grade%202-2021_pypxs5t.pdf', 'ma2': 'https://giwmscdnone.gov.np/media/pdf_upload/0002_MyMathematics2NepaliEdition_ma2mzgd.pdf', 'np3': 'https://giwmscdnone.gov.np/media/pdf_upload/%E0%A4%AE%E0%A5%87%E0%A4%B0%E0%A5%8B%20%E0%A4%A8%E0%A5%87%E0%A4%AA%E0%A4%BE%E0%A4%B2%E0%A5%80%20%E0%A4%95%E0%A4%95%E0%A5%8D%E0%A4%B7%E0%A4%BE%20%E0%A5%A9-%E0%A5%A8%E0%A5%A6%E0%A5%AD%E0%A5%AE_jfxs4bm.pdf', 'en3': 'https://giwmscdnone.gov.np/media/pdf_upload/My%20English%20Grade%203-2021_zuaeyhr.pdf', 'ma3': 'https://giwmscdnone.gov.np/media/pdf_upload/%E0%A4%AE%E0%A5%87%E0%A4%B0%E0%A5%8B%20%E0%A4%97%E0%A4%A3%E0%A4%BF%E0%A4%A4%20%E0%A4%95%E0%A4%95%E0%A5%8D%E0%A4%B7%E0%A4%BE%20%E0%A5%A9-%E0%A5%A8%E0%A5%A6%E0%A5%AD%E0%A5%AE_imbltzd.pdf', 'se3': 'https://giwmscdnone.gov.np/media/pdf_upload/%E0%A4%B9%E0%A4%BE%E0%A4%AE%E0%A5%8D%E0%A4%B0%E0%A5%8B%20%E0%A4%B8%E0%A5%87%E0%A4%AB%E0%A5%8B%E0%A4%AB%E0%A5%87%E0%A4%B0%E0%A5%8B%20%E0%A4%95%E0%A4%95%E0%A5%8D%E0%A4%B7%E0%A4%BE%20%E0%A5%A9_gbzlusp.pdf', 'np5': 'https://giwmscdnone.gov.np/media/pdf_upload/%E0%A4%A8%E0%A5%87%E0%A4%AA%E0%A4%BE%E0%A4%B2%E0%A5%80%20%E0%A4%95%E0%A4%95%E0%A5%8D%E0%A4%B7%E0%A4%BE%20%E0%A5%AB_etjdqfw.pdf', 'ma5e': 'https://giwmscdnone.gov.np/media/pdf_upload/%E0%A4%97%E0%A4%A3%E0%A4%BF%E0%A4%A4%20%E0%A4%95%E0%A4%95%E0%A5%8D%E0%A4%B7%E0%A4%BE%20%E0%A5%AB%20(%E0%A4%85%E0%A4%82%E0%A4%97%E0%A5%8D%E0%A4%B0%E0%A4%9C%E0%A5%80%20%E0%A4%85%E0%A4%A8%E0%A5%81%E0%A4%B5%E0%A4%BE%E0%A4%A6)_agnb8n4.pdf', 'sc5': 'https://giwmscdnone.gov.np/media/pdf_upload/%E0%A4%B5%E0%A4%BF%E0%A4%9C%E0%A5%8D%E0%A4%9E%E0%A4%BE%E0%A4%A8%20%E0%A4%A4%E0%A4%A5%E0%A4%BE%20%E0%A4%AA%E0%A5%8D%E0%A4%B0%E0%A4%B5%E0%A4%BF%E0%A4%A7%E0%A4%BF%20%E0%A4%95%E0%A4%95%E0%A5%8D%E0%A4%B7%E0%A4%BE%20%E0%A5%AB%20(%E0%A4%A8%E0%A5%87%E0%A4%AA%E0%A4%BE%E0%A4%B2%E0%A5%80%20%E0%A4%B8%E0%A4%82%E0%A4%B8%E0%A5%8D%E0%A4%95%E0%A4%B0%E0%A4%A3)_lhcgijf.pdf', 'so5': 'https://giwmscdnone.gov.np/media/pdf_upload/%E0%A4%B8%E0%A4%BE%E0%A4%AE%E0%A4%BE%E0%A4%9C%E0%A4%BF%E0%A4%95%20%E0%A4%85%E0%A4%A7%E0%A5%8D%E0%A4%AF%E0%A4%AF%E0%A4%A8%20%E0%A4%A4%E0%A4%A5%E0%A4%BE%20%E0%A4%AE%E0%A4%BE%E0%A4%A8%E0%A4%B5%20%E0%A4%AE%E0%A5%81%E0%A4%B2%E0%A5%8D%E0%A4%AF%E0%A4%AE%E0%A4%BE%E0%A4%A8%E0%A5%8D%E0%A4%AF%E0%A4%A4%E0%A4%BE%20%E0%A4%95%E0%A4%95%E0%A5%8D%E0%A4%B7%E0%A4%BE%20%E0%A5%AB%20(%E0%A4%A8%E0%A5%87%E0%A4%AA%E0%A4%BE%E0%A4%B2%E0%A5%80%20%E0%A4%B8%E0%A4%82%E0%A4%B8%E0%A5%8D%E0%A4%95%E0%A4%B0%E0%A4%A3)_srmp9sk.pdf', 'hp5': 'https://giwmscdnone.gov.np/media/pdf_upload/class%205%20health_fyd66vj.pdf', 'np6': 'https://giwmscdnone.gov.np/media/pdf_upload/%E0%A4%A8%E0%A5%87%E0%A4%AA%E0%A4%BE%E0%A4%B2%E0%A5%80%20%E0%A4%95%E0%A4%95%E0%A5%8D%E0%A4%B7%E0%A4%BE%20%E0%A5%AC-2082_6evwjnp.pdf', 'ma6': 'https://giwmscdnone.gov.np/media/pdf_upload/%E0%A4%97%E0%A4%A3%E0%A4%BF%E0%A4%A4%20%E0%A4%95%E0%A4%95%E0%A5%8D%E0%A4%B7%E0%A4%BE%20%E0%A5%AC-2078_h7fxaj7.pdf', 'sc6': 'https://giwmscdnone.gov.np/media/pdf_upload/%E0%A4%B5%E0%A4%BF%E0%A4%9C%E0%A5%8D%E0%A4%9E%E0%A4%BE%E0%A4%A8%20%E0%A4%A4%E0%A4%A5%E0%A4%BE%20%E0%A4%AA%E0%A5%8D%E0%A4%B0%E0%A4%B5%E0%A4%BF%E0%A4%A7%E0%A4%BF%20%E0%A4%95%E0%A4%95%E0%A5%8D%E0%A4%B7%E0%A4%BE%20%E0%A5%AC-2078_sviowyj.pdf', 'so6': 'https://giwmscdnone.gov.np/media/pdf_upload/5.Reduced-Class%206%20Social%20Final_l9n6lkg.pdf', 'hp6': 'https://giwmscdnone.gov.np/media/pdf_upload/hpc6_myg8e4n.pdf', 'np7': 'https://giwmscdnone.gov.np/media/pdf_upload/7.Reduced-class%207%20Nepali%20final_lnxtmxf.pdf', 'ma7': 'https://giwmscdnone.gov.np/media/pdf_upload/0007_MathsGrade7NepaliEdition_gtyci7i.pdf', 'sc7': 'https://giwmscdnone.gov.np/media/pdf_upload/9.Reduced-class%207%20science%20final_ypdi9pg.pdf', 'np9': 'https://giwmscdnone.gov.np/media/pdf_upload/6.Reduced-class%209%20Nepali_1tgrnzq.pdf', 'ma9': 'https://giwmscdnone.gov.np/media/pdf_upload/Maths%20Grade%20-9%20(Nepali)_ssdrrmo.pdf', 'om9': 'https://giwmscdnone.gov.np/media/pdf_upload/Optional%20Mathematics%20Grade%209%20(2082)_pktos0d.pdf', 'sc9': 'https://giwmscdnone.gov.np/media/pdf_upload/class%209%20Science%20final%202082_4echm3f.pdf', 'cs9': 'https://giwmscdnone.gov.np/media/pdf_upload/Computer%20Science%20Grade%209_r12pxcl.pdf', 'ac9': 'https://giwmscdnone.gov.np/media/pdf_upload/4.%20Reduced-class%209%20account%20final_9sk9qfx.pdf', 'ec9': 'https://giwmscdnone.gov.np/media/pdf_upload/%E0%A4%85%E0%A4%B0%E0%A5%8D%E0%A4%A5%E0%A4%B6%E0%A4%BE%E0%A4%B8%E0%A5%8D%E0%A4%A4%E0%A5%8D%E0%A4%B0%20%E0%A4%95%E0%A4%95%E0%A5%8D%E0%A4%B7%E0%A4%BE%20%E0%A5%AF_ddbtrjm.pdf', 'np10': 'https://giwmscdnone.gov.np/media/pdf_upload/class%2010%20Nepali%20Final_kjvwvtg.pdf', 'ma10': 'https://giwmscdnone.gov.np/media/pdf_upload/%E0%A4%97%E0%A4%A3%E0%A4%BF%E0%A4%A4%20%E0%A4%95%E0%A4%95%E0%A5%8D%E0%A4%B7%E0%A4%BE%20-%20%E0%A5%A7%E0%A5%A6_ncrmipa.pdf', 'sc10': 'https://giwmscdnone.gov.np/media/pdf_upload/2.%20Reduced-class%2010%20science%20Final%2011.2.2025_zbgnya7.pdf', 'so10': 'https://giwmscdnone.gov.np/media/pdf_upload/1.%20Reduced-class%2010%20Samajik%20Final%202082.5.5_uymulzg.pdf', 'cs10': 'https://giwmscdnone.gov.np/media/pdf_upload/CSGrade%2010_rs8obhn.pdf'}
for k,x in S.items(): x['file']=FILES.get(k) or (x['url'] if '.pdf' in x['url'] else None)
SUB={"nepali":("नेपाली","Nepali"),"english":("अङ्ग्रेजी","English"),"maths":("गणित","Mathematics"),"serofero":("हाम्रो सेरोफेरो","Hamro Serophero (Our Surroundings)"),"science":("विज्ञान तथा प्रविधि","Science and Technology"),"social":("सामाजिक अध्ययन तथा मानवमूल्य शिक्षा","Social Studies and Human Values"),"hpca":("स्वास्थ्य, शारीरिक तथा सिर्जनात्मक कला","Health, Physical and Creative Arts"),"opt-maths":("ऐच्छिक गणित","Optional Mathematics"),"computer":("कम्प्युटर विज्ञान","Computer Science"),"accountancy":("कार्यालय सञ्चालन तथा लेखा","Office Management and Accountancy"),"economics":("अर्थशास्त्र","Economics"),"physics":("भौतिक विज्ञान","Physics"),"chemistry":("रसायन विज्ञान","Chemistry"),"biology":("जीव विज्ञान","Biology"),"applied-maths":("प्रयोगात्मक गणित","Applied Mathematics"),"business":("व्यवसाय अध्ययन","Business Studies"),"accounting":("लेखाविधि","Accounting"),"tvet-computer":("कम्प्युटर इन्जिनियरिङ (प्राविधिक धार)","Computer Engineering (technical stream)"),"tvet-electrical":("विद्युत् इन्जिनियरिङ (प्राविधिक धार)","Electrical Engineering (technical stream)"),"ecd":("सिकाइका क्षेत्र","Learning areas")}
books=[];cur=None
for f in "abcde":
  for n,l in enumerate(open(f"src/{f}.txt",encoding="utf8"),1):
    l=l.rstrip("\n")
    if not l.strip(): continue
    try:
      if l[0]=="@":
        p=l.split();font=p[3];cur=dict(grade=int(p[1]),subject=p[2],font=font,source=p[4][2:],hoursSource=(p[5][4:] if len(p)>5 else None),chapters=[]);books.append(cur);continue
      N=conv if font=="preeti" else (lambda x:x.strip())
      if l[0]=="#":
        for x in l[2:].split("|"):
          a=(x.split(";")+["",""])[:3]
          cur["chapters"].append(dict(ne=None,en=a[0],page=None,hours=int(a[1]) if a[1] else None,genre=None,topics=[dict(ne=None,en=t) for t in a[2].split("~") if t]))
        continue
      a,_,b=l[2:].partition(" =>");a=a.strip()
      if l[0]=="U":
        q=[x.strip() for x in re.split(r"\s\|",b)]+[""]*3
        page=int(q[0]) if q[0] else None
        if font=="english": ne=conv(q[1]) if q[1] else None;c=dict(ne=ne,en=a,page=page,hours=int(q[2]) if q[2] else None,genre=None)
        else: c=dict(ne=N(a),en=q[1] or None,page=page,hours=None,genre=N(q[2]) if q[2] else None)
        c["topics"]=[];cur["chapters"].append(c)
      else:
        cur["chapters"][-1]["topics"].append(dict(ne=conv(b.strip()) if b.strip() else None,en=a) if font=="english" else dict(ne=N(a),en=b.strip()))
    except Exception as e: print("ERR",f,n,repr(e),l)
bad=re.compile("[\u0001-\u0008]|^[ािीुूृेैोौ्]| [ािीुूृेैोौ्]|्[ािीुूेैोौ]|[ािीुूेैोौ]{2}|््")
for b in books:
  g_=b["grade"];b["id"]=f"g{g_}-{b['subject']}" if g_ else "ecd"
  ne,en=SUB[b["subject"]]
  if b["subject"]=="social" and g_>=9: ne,en=("सामाजिक अध्ययन","Social Studies") if g_<11 else ("सामाजिक अध्ययन तथा जीवनोपयोगी शिक्षा","Social Studies and Life Skills")
  b["title"]=dict(ne=ne,en=en);so=S[b["source"]]
  b["status"]=so["level"];b["curriculum"]=so["curriculum"]
  ent=S[b["source"]]["title"]
  for i,c in enumerate(b["chapters"],1):
    c["id"]=f"{b['id']}-{i:02d}";c["number"]=i
    for j,t in enumerate(c["topics"],1): t["id"]=f"{c['id']}-{j:02d}";t["number"]=j
    for x in [c]+c["topics"]:
      if x["ne"] and (bad.search(x["ne"]) or (re.search("[A-Za-z]",x["ne"]))): print("BAD",x["id"],repr(x["ne"]))
if __name__=="__main__":
  ids=[x["id"] for b in books for c in b["chapters"] for x in [c]+c["topics"]];assert len(ids)==len(set(ids))
  for b in books:
    h=[c["hours"] for c in b["chapters"]]
    pp=[c["page"] for c in b["chapters"] if c["page"]]
    print(b["id"],b["status"],len(b["chapters"]),sum(len(c["topics"]) for c in b["chapters"]),"hours",sum(x or 0 for x in h) if any(h) else "-", "" if pp==sorted(pp) else "PAGE ORDER")
  if len(sys.argv)>1:
    for b in books:
      if b["source"] in sys.argv[1:]:
        for c in b["chapters"]:
          print("■",c["ne"],"|",c["en"],c["genre"] or "");
          print("   "," / ".join(t["ne"] or "" for t in c["topics"]))
