import json
import numpy as np
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
rows=json.load(open('analysis/final-cases.json'));weights=[270,360,450,540,720]
plt.rcParams.update({'font.family':'DejaVu Sans','font.size':10,'axes.spines.top':False,'axes.spines.right':False,'axes.edgecolor':'#c6cdc0','axes.labelcolor':'#566750','xtick.color':'#66745d','ytick.color':'#66745d','figure.facecolor':'#f6f5f0','axes.facecolor':'#f6f5f0'})
fig,axes=plt.subplots(1,2,figsize=(11.8,4.1));green='#285440';orange='#c7763e'
for mass in [8,12,16]:
 r=[next(r for r in rows if r['design']['plate_lb']==w and r['design']['pumpkin_lb']==mass)['range_ft'] for w in weights]
 axes[0].plot(weights,r,color=green,alpha=1 if mass==12 else .4,linewidth=2.3 if mass==12 else 1,marker='o' if mass==12 else None,label=f'{mass} lb pumpkin')
peak=[max(r['peak_pivot_lbf'] for r in rows if r['design']['plate_lb']==w) for w in weights]
axes[1].plot(weights,peak,color=orange,linewidth=2.3,marker='o')
for ax in axes:
 ax.axvspan(435,465,color='#dce5d5',alpha=.8,zorder=-1);ax.set_xlabel('Plate counterweight (lb)',labelpad=12);ax.set_xticks(weights);ax.grid(axis='y',alpha=.17);ax.set_axisbelow(True)
axes[0].set_ylabel('Calculated range from pivot (ft)');axes[0].set_title('Distance rises with weight',loc='left',fontweight='bold',pad=18,color=green);axes[0].legend(frameon=False,fontsize=9)
axes[1].set_ylabel('Largest sampled pivot resultant (lbf)');axes[1].set_title('Peak loading rises far faster',loc='left',fontweight='bold',pad=18,color=green)
axes[1].annotate('450 lb review candidate',xy=(450,peak[weights.index(450)]),xytext=(285,max(peak)*.62),arrowprops={'arrowstyle':'-','color':'#819675'},fontsize=9,color=green)
fig.text(.075,.015,'Same geometry throughout. Ideal joints; assumed flight drag. Results are uncalibrated; the 450 lb highlight is not a structural approval.',fontsize=8,color='#72816a')
fig.tight_layout(rect=[.02,.06,.99,1]);fig.savefig('analysis/counterweight-comparison.png',dpi=180);fig.savefig('analysis/counterweight-comparison.svg');plt.close(fig)
