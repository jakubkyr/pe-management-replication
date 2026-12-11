import pandas as pd, numpy as np, json
d=pd.read_stata('../../Replication package (openICPSR 113354)/PE/petopost.dta', convert_categoricals=False)
developed=["Australia","Canada","France","Germany","Greece","Republic of Ireland","Italy","Japan","New Zealand","Poland","Portugal","Singapore","Spain","Sweden","United Kingdom","United States"]
d['dev']=d.country.isin(developed)
grid=np.round(np.arange(1,5.0001,0.05),2)
def kde(x):
    x=np.asarray(x); n=len(x); sd=x.std(ddof=1); iqr=np.subtract(*np.percentile(x,[75,25]))
    bw=0.9*min(sd,iqr/1.34)*n**-0.2
    z=(grid[:,None]-x[None,:])/bw
    return np.round(np.exp(-0.5*z**2).sum(1)/(n*bw*np.sqrt(2*np.pi)),4).tolist()
groups=[o for o in d.ownership.unique() if o!="Other"]
out={"grid":grid.tolist(),"regions":{}}
for reg,sub in [("all",d),("developed",d[d.dev]),("developing",d[~d.dev])]:
    r={"dens":{},"stats":{}}
    for g in groups+["All except PE"]:
        x=sub.management[sub.ownership!="Private Equity"] if g=="All except PE" else sub.management[sub.ownership==g]
        r["dens"][g]=kde(x); r["stats"][g]={"n":int(len(x)),"mean":round(x.mean(),3),"median":round(x.median(),3),"share_above3":round((x>3).mean(),3)}
    out["regions"][reg]=r
# figure 2 raw/adjusted
d2=d[d.ownership!="Other"].copy()
M=np.hstack([np.ones((len(d2),1)),pd.get_dummies(d2.cty.astype(str),drop_first=True).values,pd.get_dummies(d2.sic_survey.astype(str),drop_first=True).values]).astype(float)
b,*_=np.linalg.lstsq(M,d2.management.values,rcond=None)
d2['adj']=d2.management.values-M@b+d2.management.mean()
f2=d2.groupby('ownership').agg(raw=('management','mean'),adj=('adj','mean'),n=('management','size')).round(3)
print(f2.sort_values('raw'))
out["fig2"]=f2.reset_index().to_dict('records')
# per-country
c=d.groupby('country').apply(lambda s: pd.Series({"n":len(s),"n_pe":int(s.o_pe.sum()),"pe":round(s.management[s.o_pe==1].mean(),3) if s.o_pe.sum()>0 else None,"other":round(s.management[s.o_pe==0].mean(),3),"dev":bool(s.dev.iloc[0])}),include_groups=False)
print(c.sort_values('n_pe'))
out["countries"]=c.reset_index().to_dict('records')
json.dump(out,default=float,fp=open('data.json','w'))
