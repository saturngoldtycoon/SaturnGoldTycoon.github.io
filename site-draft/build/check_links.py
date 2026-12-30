import os,re,urllib.parse
S=os.path.expanduser('~/workspace/sgt-site-overhaul/site');bad=0;n=0
for dp,_,fs in os.walk(S):
  for f in fs:
    if not f.endswith('.html'):continue
    p=os.path.join(dp,f);t=open(p).read()
    ids=set(re.findall(r'id="([^"]+)"',t))
    for u in re.findall(r'(?:href|src|srcset|poster|data-src)="([^"]+)"',t):
      u=u.split()[0]
      if re.match(r'(https?:|mailto:|tel:|data:|javascript:)',u):continue
      n+=1
      if u.startswith('#'):
        if u[1:] and u[1:] not in ids: print(p,u);bad+=1
        continue
      q=urllib.parse.unquote(u.split('#')[0].split('?')[0])
      if not q: continue
      tp=os.path.join(S,q.lstrip('/')) if q.startswith('/') else os.path.normpath(os.path.join(dp,q))
      if os.path.isdir(tp): tp=os.path.join(tp,'index.html')
      if not os.path.exists(tp): print(p,u);bad+=1
      elif '#' in u and u.endswith('.html')==False and tp.endswith('.html'):
        frag=u.split('#',1)[1]
        if frag and f'id="{frag}"' not in open(tp).read(): print(p,u,'(missing anchor)');bad+=1
print('checked',n,'broken',bad)
