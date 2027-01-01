// Runs the calculation code embedded in index.html
const assert=require('assert'),fs=require('fs'),os=require('os'),path=require('path'),X=require('exceljs');
const src=fs.readFileSync(path.join(__dirname,'index.html'),'utf8').split('<script id="core">')[1].split('</script>')[0];
const mod={exports:{}};new Function('module',src)(mod);
const{SAMPLE,TAYLOR,parse,guessMode,analyze,workbook,setLang}=mod.exports;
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
const z=analyze(trap,'cum');near(z.total,15+65);assert.equal(z.res[0].res,0);assert(z.M);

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
    await workbook(X,analyze(trap,'cum',{avg:'simple'}),trap).xlsx.writeFile(path.join(os.tmpdir(),`chain-ladder-trap-${lang}.xlsx`));}
  console.log('All tests passed');
})();
