import numpy as np, json
z=np.load('ndvi_cenas.npz'); dates=z['dates']; cube=z['cube']
def per(d):
    y,m=int(d[:4]),int(d[5:7])
    if 3<=m<=8: return f'{y}-chuva'
    return f'{y if m>=9 else y-1}-seca'
keys=sorted(set(per(d) for d in dates))
layers=[];meta=[]
for k in keys:
    idx=[i for i,d in enumerate(dates) if per(d)==k]
    sub=cube[idx]; n=np.sum(~np.isnan(sub),0)
    med=np.nanmedian(sub,0); med[n<2]=np.nan
    cov=np.mean(~np.isnan(med))
    print(k,len(idx),'cobertura',round(cov,3),'ndvi medio',np.nanmean(med).round(3))
    layers.append(med); meta.append(dict(p=k,n=len(idx),cob=round(float(cov),3)))
np.savez_compressed('semestres.npz',keys=np.array(keys),cube=np.stack(layers))
