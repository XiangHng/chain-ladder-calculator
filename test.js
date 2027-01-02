// Runs the calculation code embedded in index.html
const assert=require('assert'),fs=require('fs'),os=require('os'),path=require('path'),X=require('exceljs');
const src=fs.readFileSync(path.join(__dirname,'index.html'),'utf8').split('<script id="core">')[1].split('</script>')[0];
const mod={exports:{}};new Function('module',src)(mod);
const{SAMPLE,TAYLOR,compare,parse,guessMode,analyze,workbook,setLang}=mod.exports;
const near=(a,b,tol=.01)=>assert(Math.abs(a-b)<=tol,a+' != '+b);
const total=a=>a.reduce((x,y)=>x+y,0);

const rows=parse(SAMPLE).rows,r=analyze(rows,'cum');
near(r.total,1724);near(r.f[0],1.5);near(r.f[1],1.2);near(r.f[2],1.05);assert.equal(r.warns.length,0);
const inc=rows.map(([a,d,v])=>[a,d,v-(d>1?rows.find(x=>x[0]===a&&x[1]===d-1)[2]:0)]);near(analyze(inc,'inc').total,1724);
assert.equal(guessMode(rows),'cum');assert.equal(guessMode([[2020,1,100],[2020,2,50],[2020,3,20],[2021,1,90],[2021,2,40]]),'inc');

// input formats
const long='accident_year,development_year,paid\n';
assert(parse(long+'2024,1,').errors.length);
assert(parse(long+'2024,1,1,200').errors.length);
assert.equal(parse(long+'2024,1,"1,200"').rows[0][2],1200);
assert.equal(parse('事故年,发展年,赔款金额\n2024,1,5').rows[0][2],5);
assert.deepEqual(parse('Year\tDev 1\tDev 2\n2023\t1,000\t(5)\n2024\t1,100\t').rows,[[2023,1,1000],[2023,2,-5],[2024,1,1100]]);
assert.deepEqual(parse('2023\t10\t20\n2024\t11').rows,[[2023,1,10],[2023,2,20],[2024,1,11]]);
assert(parse('ay,dev,paid\n2022,1,1000').errors.length,'unknown three-column header must not be read as a triangle');
assert(parse('Year,1,2\n2024,1,200,5').errors.length,'unquoted thousands separator');
assert(parse('2022\t1\t1000\n2022\t2\t1500').errors.length,'headerless three columns');

// data problems
const bad=(x,k)=>assert(analyze(x,'cum').errors.join().includes(k),k);
bad(rows.filter(x=>!(x[0]===2023&&x[1]===2)),'Missing');bad([...rows,rows[0]],'Duplicate');bad([[2024,1,1],[2024,2,2],[2025,1,1]],'At least 3');

// more accident years than development years
const trap=parse('Year,1,2,3\n2018,100,150,165\n2019,100,150,165\n2020,100,150,165\n2021,100,150\n2022,100').rows;
const z=analyze(trap,'cum');near(z.total,15+65);assert.equal(z.res[0].res,0);assert.equal(z.M,null);

// options
const simple=analyze(rows,'cum',{avg:'simple',recent:3});near(simple.total,1724);assert.equal(simple.M,null);
const odd=rows.map(x=>x[0]===2022&&x[1]===2?[2022,2,3000]:x);
near(analyze(odd,'cum',{excluded:new Set(['2022:0','2022:1'])}).f[0],1.5);
const d=analyze(rows,'cum',{rate:.05,tail:1.1});
near(total(d.flows.map(x=>x.paid)),d.total);assert(d.pv<d.total);
near(analyze(rows,'cum',{rate:0}).pv,1724);
const prem=[2000,2000,2000,2000],p=analyze(rows,'cum',{premiums:prem,elr:.8}).prem;
near(p.bfTotal,total(r.res.map(x=>.8*2000*(1-1/x.cdf))));
near(p.ccElr,total(r.res.map(x=>x.latest))/total(r.res.map(x=>2000/x.cdf)),1e-9);
assert(analyze(rows,'cum',{premiums:[1]}).premNote);

// input validation
const H='Year,1,2,3\n',run=(s,o)=>{const p=parse(s);assert.deepEqual(p.errors,[]);return analyze(p.rows,guessMode(p.rows),o)};
assert.equal(run(H+'2021,100,150,140\n2022,110,170\n2023,120').mode,'cum');
const incOf=a=>a.map(([y,d,v])=>[y,d,v-(d>1?a.find(x=>x[0]===y&&x[1]===d-1)[2]:0)]);
assert.equal(guessMode(incOf(parse(TAYLOR).rows)),'inc');
assert(parse('Year,1,3,4\n2021,100,150,165').errors.length);
assert.equal(parse('Year,12,24,36\n2021,100,150,165').errors.length,0);
assert(parse('Year\t1\t2\n2021\t100,5\t150').errors.length);
assert(parse(H+'2021,0x64,150,165').errors.length);
assert(run(H+'2021,100,150,165\n2022,110,17000\n2023,120').warns.some(w=>w.includes('Check the latest value')));

// reserving scenarios: accident years separated by ';'
const tri=(start,s)=>{const r=s.split(';'),n=r[0].split(',').length;return parse('Year,'+Array.from({length:n},(_,j)=>j+1)+'\n'+r.map((x,i)=>`${start+i},${x}`).join('\n')).rows};
const cl=(rows,o)=>analyze(rows,'cum',o),ult=a=>total(a.res.map(x=>x.ult));
const t1=tri(2021,'100000,150000,180000,200000,210000;120000,180000,216000,237600;140000,210000,252000;160000,240000;180000');
const t2=tri(2020,'200000,280000,310000,330000,340000,345000;250000,400000,460000,490000,510000;180000,350000,420000,450000;300000,390000,430000;220000,380000;400000');
const t3=tri(2021,'100000,150000,180000,200000,210000;110000,165000,198000,220000;120000,180000,216000;130000,195000;1000000');
const t4=parse('accident_year,1,2,3,4\n2022,100000,150000,180000,200000\n2023,120000,180000,216000,\n2024,140000,210000,,\n2025,0,,,').rows;
const t5=tri(2016,'100000,140000,170000,190000,205000,215000,222000,227000,231000,234000;110000,154000,187000,209000,225000,236000,243000,248000,252000;120000,168000,204000,228000,245000,257000,265000,271000;130000,182000,221000,247000,265000,278000,287000;140000,196000,238000,266000,285000,299000;150000,210000,255000,285000,306000;160000,224000,272000,304000;170000,238000,289000;180000,252000;190000');
const t9=tri(2022,'100000,150000,180000,200000;120000,180000,216000;140000,210000;160000');
const t10=tri(2021,'100000,150000,180000,200000;120000,180000,220000;140000,220000;160000');

near(cl(t1).total,342382,1);near(cl(t1).M.total,6061,1);assert(cl(t1).M.total<total(cl(t1).M.se));
assert(cl(t2).warns.length);near(cl(t2,{excluded:new Set(['2023:0'])}).total,639906,1);
const big3=cl(t3);near(big3.total,1225000,1);assert.equal(big3.level,'Low');assert(big3.warns.some(w=>w.includes('2025')));assert.equal(big3.M,null);
const z4=cl(t4);near(z4.total,94000,1);assert(z4.warns.some(w=>w.includes('2025')));assert(z4.res.every(x=>Number.isFinite(x.ult)));
const tails=[1,1.01,1.03,1.05].map(tail=>cl(t5,{tail}));
tails.forEach((r,i)=>{near(total(r.flows.map(x=>x.paid)),r.total,.01);if(i)assert(ult(r)>ult(tails[i-1])&&r.res.every((x,k)=>x.res>tails[i-1].res[k].res))});
const bf=(rows,premiums,elr)=>cl(rows,{premiums,elr}).prem.bfTotal;
near(bf(t1,[4e5,45e4,5e5,55e4,6e5],.65),362839,1);near(bf(t9,[3e5,4e5,5e5,6e5],.7),325500,1);near(cl(t9).total,254000,1);
near(cl(t10).total,269959,1);near(cl(t10,{avg:'simple'}).total,268583,1);near(cl(t10,{avg:'median'}).total,263457,1);
const t12=cl(t9);assert.equal(t12.M,null);assert(t12.mackText.includes('not available')&&t12.mackText.includes('extrapolated'));
const own=cl(t10,{overrides:new Map([[2,1.2]])});near(own.f[2],1.2,1e-9);near(own.res[1].res,220000*.2);assert.equal(own.M,null);
assert(cl(t1,{excluded:new Set(['2021:0','2022:0','2023:0'])}).warns.some(w=>w.includes('single observation')));
const cmp=compare(t10,'cum',{tail:1.05,premiums:[3e5,4e5,5e5,6e5],elr:.7},cl(t10,{tail:1.05,premiums:[3e5,4e5,5e5,6e5],elr:.7}));
assert.equal(cmp.length,8);assert.equal(cmp[0].diff,0);near(cmp[2].res,263457,1);
// Published Mack (1993) results for the Taylor-Ashe triangle
const big=parse(TAYLOR).rows,m=analyze(big,'cum');
near(m.total,18680856,2);near(m.M.total,2447095,2);
[0,75535,121699,133549,261406,411010,558317,875328,971258,1363155].forEach((v,i)=>near(m.M.se[i],v,2));
assert.equal(analyze(big,'cum',{tail:1.02}).M,null);

(async()=>{
  for(const lang of['en','zh']){setLang(lang);
    const a=analyze(big,'cum',{rate:.03,tail:1.02,premiums:Array(10).fill(8e6),elr:.7,excluded:new Set(['2016:4'])});
    const w=workbook(X,a,big);assert.equal(w.worksheets.length,7);
    await w.xlsx.writeFile(path.join(os.tmpdir(),`chain-ladder-${lang}.xlsx`));
    await workbook(X,analyze(t10,'cum',{avg:'median',overrides:new Map([[2,1.2]])}),t10).xlsx.writeFile(path.join(os.tmpdir(),`chain-ladder-median-${lang}.xlsx`));
    await workbook(X,analyze(trap,'cum',{avg:'simple'}),trap).xlsx.writeFile(path.join(os.tmpdir(),`chain-ladder-trap-${lang}.xlsx`));}
  console.log('All tests passed');
})();
