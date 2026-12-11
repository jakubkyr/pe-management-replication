import pandas as pd, numpy as np, json
d=pd.read_stata('../../Replication package (openICPSR 113354)/PE/petopost.dta', convert_categoricals=False)
print(d.isna().sum()[d.isna().sum()>0]); print(d.analyst.nunique(), d.sic_survey.nunique())
own=["o_founder","o_famceo","o_famextceo","o_dispersed","o_private","o_gov","o_other","o_managers"]
ctrl=["lemp_firm","lemp_firmm","lfirmage","lfirmagem","ldegree_t","ldegree_tm","reliability","reliability_miss","i_comptenure","i_comptenure_miss","i_seniority","i_seniority_miss","duration","duration_miss"]
def ols(y, X_cols, fac, data, keep):
    cols=[y]+X_cols+fac+['account_id']
    s=data[cols].dropna()
    X=s[X_cols].astype(float)
    parts=[np.ones((len(s),1)), X.values]
    for f in fac:
        parts.append(pd.get_dummies(s[f].astype(str),drop_first=True).values.astype(float))
    M=np.hstack(parts); yv=s[y].values
    b,*_=np.linalg.lstsq(M,yv,rcond=None)
    e=yv-M@b
    # clustered HC1 by firm
    Q,R=np.linalg.qr(M); 
    rank=np.linalg.matrix_rank(R)
    # use pinv of X'X
    XtX_inv=np.linalg.pinv(M.T@M)
    g=pd.Series(range(len(s))).groupby(s['account_id'].values).indices
    meat=np.zeros((M.shape[1],M.shape[1]))
    for idx in g.values():
        u=M[idx].T@e[idx]; meat+=np.outer(u,u)
    n,k=len(s),rank; G=len(g)
    V=XtX_inv@meat@XtX_inv*(G/(G-1))*((n-1)/(n-k))
    out={}
    for c in keep:
        i=1+X_cols.index(c); out[c]=(round(b[i],3),round(np.sqrt(V[i,i]),3))
    return out,n
res={}
for nm,X,fac in [("t2_1",own,[]),("t2_2",own,["cty","sic_survey"]),("t2_3",own+ctrl,["cty","sic_survey","analyst"])]:
    o,n=ols("zmanagement",X,fac,d,own); res[nm]=(o,n); print(nm,n,o)
t3={}
for y,extra in [("zallops",[]),("ztargets",[]),("zpeople",[]),("zorg_inputs",["zcount"]),("zorg_demand",["zcount"])]:
    o,n=ols(y,["o_pe"]+extra+ctrl,["cty","sic_survey","analyst"],d,["o_pe"]); t3[y]=(o["o_pe"],n); print(y,n,o)
json.dump({"t2":res,"t3":t3},open('regs.json','w'))
