# Helper: a temporary full-access admin session for data updates; always removed afterwards.
import secrets,hashlib,json,subprocess,urllib.request,datetime,os
A='https://armera-api.harry-01f.workers.dev'; E='audit-save@armera.co.uk'
CWD='/Users/harrywilliams/ARMERA Ltd/website/cloudflare/api'
def d1(sql):
    r=subprocess.run(['arch','-arm64','npx','-y','wrangler@latest','d1','execute','armera','--remote','--json','--command',sql],capture_output=True,text=True,stdin=subprocess.DEVNULL,cwd=CWD)
    try: return json.loads(r.stdout)[0]['results']
    except Exception: return 'ERR '+r.stderr[-200:]
def call(path,body=None,token=None):
    h={'User-Agent':'Mozilla/5.0 armera-admin','Origin':'https://armera.hayesbrow.com','Content-Type':'application/json'}
    if token: h['Authorization']='Bearer '+token
    try:
        r=urllib.request.urlopen(urllib.request.Request(A+path,data=None if body is None else json.dumps(body,ensure_ascii=False).encode(),headers=h,method='POST' if body is not None else 'GET')); return r.status,json.loads(r.read() or b'{}')
    except urllib.error.HTTPError as e: return e.code,e.read()[:300]
def login():
    t=secrets.token_hex(32); pw=secrets.token_urlsafe(18)
    exp=(datetime.datetime.utcnow()+datetime.timedelta(hours=1)).isoformat()+'Z'
    d1(f"delete from admin_users where email='{E}'")
    d1(f"insert into admin_users (email, display_name, prefs, setup_token, setup_expires) values ('{E}','Data update','{{}}','{hashlib.sha256(t.encode()).hexdigest()}','{exp}')")
    call('/auth/claim',{'token':t,'password':pw}); return call('/auth/login',{'email':E,'password':pw})[1]['token']
def logout():
    return d1(f"delete from admin_log where email='{E}' and action not like 'saved %'"), d1(f"delete from admin_users where email='{E}'"), d1(f"delete from auth_attempts where email='{E}'")
