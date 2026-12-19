"""Refresh the 2026/27 Formtall snapshots. Run from the repository root."""
import csv
import gzip
import io
import json
import os
import re
import subprocess
import sys
import unicodedata
from collections import defaultdict
from datetime import date, datetime
from pathlib import Path
from zoneinfo import ZoneInfo
from bs4 import BeautifulSoup

TODAY = datetime.now(ZoneInfo('Europe/Oslo')).date()
MONTH = 'jan. feb. mars apr. mai juni juli aug. sep. okt. nov. des.'.split()
MAP = json.loads(Path('scripts/names.json').read_text())
LEAGUES = ['ENG_1_premier-league', 'GER_1_bundesliga', 'ESP_1_la-liga',
           'ITA_1_serie-a', 'FRA_1_ligue-1']
ERRORS = []
CACHE = os.getenv('FORMTALL_FIXTURES')


def require(test, msg):
    if not test:
        raise ValueError(msg)


def get(url, filename):
    if CACHE:
        return (Path(CACHE) / filename).read_bytes()
    return subprocess.check_output(['curl', '-fsSL', '--proto', '=https', '--retry', '2',
                                    '--max-time', '65', '--max-filesize', '40000000',
                                    '-A', 'Formtall/1.0 (+https://github.com/theoklems/Formtall)', url])


def csv_data(data):
    return csv.DictReader(io.StringIO(data.decode('utf-8-sig')))


def stamp(d):
    return f'{d.day}. {MONTH[d.month-1]} {d.year}'


def clean(s):
    require(s and len(s)<110 and s[0] not in '=+-@' and not re.search(r'[<>;\r\n\t]',s), 'ugyldig navn')
    return s


def norm(x):
    return ''.join(c for c in unicodedata.normalize('NFD',x.casefold()) if c.isalnum())


def html(url, filename, marker):
    soup = BeautifulSoup(get(url, filename).decode('utf8'), 'html.parser')
    text = soup.get_text(' ', strip=True)
    match = re.search(marker + r' ([A-Z][a-z]+ \d+, 20\d\d)', text)
    when = datetime.strptime(match[1], '%B %d, %Y').date()
    require(date(2026,8,1)<=when<=TODAY, 'uventet dato')
    if filename!='nba.html':
        require('2026-27' in text or '2026/27' in text, 'annen sesong')
    return when, [[a.get_text(strip=True) for a in tr.select('th,td')] for tr in soup.select('tr')]


def football_table(i, old):
    league=LEAGUES[i]
    url=f'https://raw.githubusercontent.com/oladeeayo/open-matchday/master/data/{league}/results_2627.csv'
    games=list(csv_data(get(url, league+'.csv')))
    names=MAP[str(i)]['teams']
    results=defaultdict(list)
    seen=set()
    for g in games:
        a,b=g['home'],g['away']
        require(a!=b and (a,b) not in seen and date(2026,8,1)<=date.fromisoformat(g['date'])<=TODAY,'ugyldig kamp')
        seen.add((a,b))
        h,v=int(g['ft_home']),int(g['ft_away'])
        require(0<=min(h,v)<=max(h,v)<=30,'ugyldig resultat')
        results[names[a]].append((h,v))
        results[names[b]].append((v,h))
    rows=[]
    for team,rec in results.items():
        w=sum(a>b for a,b in rec)
        d=sum(a==b for a,b in rec)
        f=sum(a for a,b in rec)
        ag=sum(b for a,b in rec)
        rows.append([team,len(rec),w,d,len(rec)-w-d,f,ag,f-ag,3*w+d])
    prev={r[0].strip('* '):r[1] for r in old['r']}
    require(len(rows)==len(prev) and all(r[1]>=prev[r[0]] for r in rows),'ufullstendig kampliste')
    rows.sort(key=lambda r:(-r[8],-r[7],-r[5],r[0]))
    return dict(r=rows,date=stamp(TODAY) if rows!=old['r'] else old['date'],url=url)


def players(i, old):
    slug=old['url'].split('/')[3]
    aliases=MAP[str(i)]
    sd,bench=html(old['sb'],slug+'.html','Updated')
    dt,stats=html(old['url'],'next.html' if not i else slug+'.next','through')
    require(bench[0][3:12]==['Apps','Min','Goals','Assists','Shots','On target','Key passes','Tackles','Yellow'],'nye kolonner')
    people={}
    clubs={norm(r[1]):r[1] for r in old['r']}
    for x in stats:
        if x[0]=='Player':
            require(x[2:] in (['Apps','MIN','G','A','xG'],['Apps','MIN','Saves']),'nye StatsNext-felt')
            continue
        name,team=clean(x[0]),clean(x[1])
        base=[int(x[2]),int(x[3])]
        detail=[None,None,None,int(x[4])] if len(x)==5 else [int(x[4]),int(x[5]),None if x[6]=='–' else float(x[6]),None]
        people[norm(name),team]=[name,team,*base,*detail,None,None,None,None,None]
    require(len(people)>280,'ufullstendig StatsNext')
    for x in bench[1:]:
        name=clean(aliases['players'].get(x[0],x[0]))
        club=aliases['clubs'].get(x[1],clubs.get(norm(x[1])))
        require(club,'ukjent klubb')
        key=norm(name),club
        app,mins,g,a,sh,sot,k,t,y=map(int,x[3:12])
        require(0<app<=38 and 0<=sot<=sh and min(mins,g,a,t,y)>=0,'ugyldige spillertall')
        row=people.setdefault(key,[name,club,app,mins,g,a,None,None,None,None,None,None,None])
        require(row[8] is None,'flere oppføringer for samme spiller')
        row[8:]=[app,y,t,sh,sot]
    rows=list(people.values())
    require(sum(r[8] or 0 for r in rows)>=0.97*sum(r[8] or 0 for r in old['r']),'manglende kamper')
    require(sum(r[8]!=None and r[6]!=None for r in rows)>230,'for få samsvar')
    return dict(r=rows,date=stamp(dt),sd=stamp(sd))


def nfl_teams(old):
    url='https://raw.githubusercontent.com/nflverse/nfldata/master/data/games.csv'
    codes='ARI ATL BAL BUF CAR CHI CIN CLE DAL DEN DET GB HOU IND JAX KC LV LAC LA MIA MIN NE NO NYG NYJ PHI PIT SF SEA TB TEN WAS'.split()
    names=dict(zip(codes,sorted(r[0] for r in old['r'])))
    games=defaultdict(list)
    for g in csv_data(get(url,'raw.githubusercontent.com')):
        if g['season']!='2026' or g['game_type']!='REG' or not g['home_score']:continue
        for side,other in [('home','away'),('away','home')]:
            games[names[g[side+'_team']]].append((g['gameday'],side,int(g[side+'_score']),int(g[other+'_score'])))
    def record(a):
        return [sum(x>y for _,_,x,y in a),sum(x<y for _,_,x,y in a),sum(x==y for _,_,x,y in a)]
    rows=[]
    for team,rec in games.items():
        rec.sort()
        w,l,d=record(rec)
        f,a=sum(g[2] for g in rec),sum(g[3] for g in rec)
        splits=['-'.join(map(str,record(group))) for group in
                [[g for g in rec if g[1]==side] for side in ['home','away']]+[rec[-5:]]]
        rows.append([team,w,l,d,round(100*(w+d/2)/len(rec),1),f,a,f-a,*splits])
    require(len(rows)==32 and sum(r[1] for r in rows)>=sum(r[1] for r in old['r']),'mangler NFL-kamper')
    return dict(r=sorted(rows,key=lambda r:-r[4]),url=url)


def nfl_players():
    root='https://github.com/nflverse/nflverse-data/releases/download/'
    url=root+'stats_player/stats_player_reg_2026.csv'
    data=list(csv_data(get(url,'github.com')))
    longest=defaultdict(int)
    plays=get(root+'pbp/play_by_play_2026.csv.gz','plays.gz')
    with gzip.open(io.BytesIO(plays),'rt') as f:
        for play in csv.DictReader(f):
            if play['season_type']!='REG' or play['play_type']=='no_play':continue
            for mode,pos in [('rushing','rusher'),('receiving','receiver')]:
                key=mode,play[pos+'_player_id']
                if key[1] and play[mode+'_yards'] not in ('','NA'):
                    longest[key]=max(longest[key],int(float(play[mode+'_yards'])))
    out=[]
    for mode in ['passing','rushing','receiving']:
        rows=[]
        for r in sorted(data,key=lambda r:-int(r[mode+'_yards']))[:25]:
            require(r['season']=='2026' and r['season_type']=='REG','feil NFL-sesong')
            name=clean(r['player_display_name'])
            yards,td=int(r[mode+'_yards']),int(r[mode+'_tds'])
            if mode=='passing':
                att,c,inter=map(int,[r['attempts'],r['completions'],r['passing_interceptions']])
                components=[(c/att-.3)*5,(yards/att-3)*.25,td/att*20,2.375-inter/att*25]
                rating=sum(max(0,min(2.375,z)) for z in components)*100/6
                rows.append([name,yards,round(yards/att,1),att,c,round(100*c/att,1),td,inter,round(rating,1)])
            else:
                rush=mode=='rushing'
                n=int(r['carries' if rush else 'receptions'])
                first=int(r[mode+'_first_downs'])
                lng=longest[mode,r['player_id']]
                require(lng>0,'manglende spill i NFL')
                row=[name,*( [yards,n] if rush else [n,yards] ),td,int(r[mode+'_20']),int(r[mode+'_40']),
                     lng,first,round(first*100/n,1),int(r[mode+'_fumbles'])]
                if not rush:row.extend([int(r['receiving_yards_after_catch']),int(r['targets'])])
                rows.append(row)
        require(len(rows)==25,'ufullstendig toppliste')
        out.append(dict(r=rows,url=url))
    return out


def nba_teams(old):
    url='https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_nba_standings/standings_2027.csv'
    data=defaultdict(dict)
    for r in csv_data(get(url,'nbat')):
        require(r['season']=='2027','feil NBA-sesong')
        name={'LAC':'L.A. Clippers','LAL':'L.A. Lakers','GS':'Golden St.'}.get(r['team_abbreviation'],r['team_location'])
        data[clean(name)][r['stat_name']]=r['display_value']
    rows=[]
    for team,s in data.items():
        rows.append([team,int(s['wins']),int(s['losses']),round(100*float(s['winPercent']),1),
                     *[float(s[k]) for k in ['avgPointsFor','avgPointsAgainst','differential']],
                     *[clean(s[k]) for k in ['Home','Road','Last Ten Games']]])
    require(len(rows)==30 and sum(x[1]-x[2] for x in rows)==0 and sum(x[1] for x in rows)>=sum(x[1] for x in old['r']),'ufullstendig NBA-tabell')
    return dict(r=sorted(rows,key=lambda r:-r[3]),url=url)


def nba_players(old):
    url=old['url']
    when,table=html(url,'nba.html','Updated')
    require(table[0][3:9]==['G','MIN','PTS','REB','AST','3PM'],'nye NBA-kolonner')
    rows=[[*map(clean,r[:3]),int(r[3]),*map(float,r[4:9])] for r in table[1:] if int(r[3])>0]
    require(sum(x[3] for x in rows)>=.97*sum(x[3] for x in old['r']),'mangler NBA-data')
    return dict(r=rows,date=stamp(when))


def refresh(data, indexes, fetch):
    try:
        results=fetch()
        if isinstance(results,dict):results=[results]
        require(len(indexes)==len(results),'feil antall tabeller')
        for j,new in zip(indexes,results):
            old=data[j]
            rows=new['r']
            require(len(rows)>=.88*len(old['r']) and all(len(r)==len(old['head']) for r in rows),'ufullstendig tabell')
            if 'date' not in new and rows!=old['r']:new['date']=stamp(TODAY)
            for key in ['date','sd']:
                if key in new:
                    def order(value):
                        d,m,y=value.split()
                        return int(y),MONTH.index(m),int(d.strip('.'))
                    require(order(new[key])>=order(old[key]),'kilden er eldre enn lagrede tall')
            json.dumps(new,allow_nan=False)
        for j,new in zip(indexes,results):
            data[j].update(new)
            print('OK',data[j]['url'],len(new['r']))
    except Exception as e:
        ERRORS.append(str(e))
        print('Beholder forrige uttrekk:',data[indexes[0]]['url'],str(e)[:200],file=sys.stderr)


def main():
    require(TODAY<=date(2027,6,30),'Ny sesong krever nye kildeadresser')
    for i in range(7):
        path=Path(f'dist/{i}.json')
        data=json.loads(path.read_text())
        if i<5:
            refresh(data,[0],lambda:football_table(i,data[0]))
            refresh(data,[1],lambda:players(i,data[1]))
        elif i==5:
            refresh(data,[0],lambda:nfl_teams(data[0]))
            refresh(data,[1,2,3],nfl_players)
        else:
            refresh(data,[0],lambda:nba_teams(data[0]))
            refresh(data,[1],lambda:nba_players(data[1]))
        temp=path.with_suffix('.tmp')
        temp.write_text(json.dumps(data,ensure_ascii=False,separators=(',',':'),allow_nan=False)+'\n')
        temp.replace(path)
    return bool(ERRORS)


if __name__=='__main__':
    sys.exit(main())
