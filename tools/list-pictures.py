"""Lists every picture and model the lessons ask for, so writers reuse ids. Run: python3 tools/list-pictures.py"""
import json,glob,os
repo=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
root=repo+'/content/'
t={};m={}
for f in sorted(glob.glob(root+'lessons/grade-*/*/*.json')):
    d=json.load(open(f,encoding='utf8'))
    for k,v in d.get('things',{}).items(): t.setdefault(k,[v,[]])[1].append(d['id'])
    for k,v in d.get('models',{}).items(): m.setdefault(k,[v,[]])[1].append(d['id'])
o=['# Pictures and models already asked for','Reuse an id when the object is the same: copy its entry into your lesson. Existing drawings: chick, mango, corn.','','## Pictures']
o+=[f"- `{k}` {v.get('en','')} / {v.get('ne','')}: {v.get('describe','')}" for k,(v,_) in sorted(t.items())]
o+=['','## Models']+[f"- `{k}`: {v.get('describe','')}" for k,(v,_) in sorted(m.items())]
open(repo+'/docs/lesson-writing/pictures.md','w',encoding='utf8').write('\n'.join(o)+'\n')
print(len(t),'pictures',len(m),'models')
