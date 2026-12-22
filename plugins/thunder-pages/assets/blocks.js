(() => {
const list = [];
const block = (category,name,html,css='',js='') => list.push({category,name,html,css,js});
const mark = '<svg width="26" height="26" viewBox="0 0 32 32" fill="currentColor" aria-hidden="true"><path d="M0 28V14L14 0v14zM3 32l29-29v14L17 32zM23 32l9-9v9z"/></svg>';
const pad='padding:clamp(32px,6vw,100px) 6%;';
const btn='display:inline-block;text-decoration:none;background:var(--accent);color:var(--ink);font-weight:700;font-size:14px;padding:14px 23px;border-radius:100px';
const heading='font-size:clamp(32px,5vw,74px);line-height:1.02;letter-spacing:-.055em;margin:0 0 24px';
const arch=`<svg viewBox="0 0 440 470" role="img" aria-label="Sun over rolling hills" xmlns="http://www.w3.org/2000/svg">
<path fill="var(--accent)" d="M0 470V220a220 220 0 0 1 440 0v250z"/>
<circle cx="254" cy="160" r="81" fill="var(--warm)"/>
<path fill="var(--brand)" d="M0 200q90 0 210 92T440 348V470H0"/>
<path fill="var(--ink)" d="M440 192Q320 202 200 329T0 396v74h440"/>
<g fill="none" stroke="var(--paper)" opacity=".7" stroke-width="1.5">${Array.from({length:12},(_,i)=>`<path d="M0 ${240+i*13} Q99 ${206+i*12} 232 ${363+i*7}T440 ${412+i*4}"/>`).join('')}</g>
<path d="M80 150q14-4 22 7 4-15 20-19m-5-21q14-4 22 7 4-15 20-19" fill="none" stroke="var(--ink)" stroke-width="3"/>
</svg>`;
block('Navigation','Studio header',`<header class="grove-nav">
  <a href="#top">${mark} Fieldwork</a>
  <nav><a href="#work">Work</a><a href="#about">About</a><a href="#contact">Contact →</a></nav>
</header>`,`.grove-nav,.grove-nav a,.grove-nav nav{display:flex;align-items:center;gap:1.7em}
.grove-nav{justify-content:space-between;padding:24px 6%;background:var(--paper);color:var(--ink);font-size:14px}
.grove-nav a{text-decoration:none;gap:.4em}
.grove-nav>a{font-size:23px;font-weight:800;letter-spacing:-1px}
.grove-nav nav a:last-child{border:1px solid;border-radius:99px;padding:9px 18px}
@media(max-width:560px){.grove-nav nav a:not(:last-child){display:none}.grove-nav{gap:6px}}`);
block('Heroes','Landscape split',`<section class="grove-hero" id="top">
  <div><small>● &nbsp; INDEPENDENT DESIGN STUDIO</small>
    <h1>Made for<br>the long <em>run.</em></h1>
    <p>We build thoughtful identities and digital experiences for people shaping a better tomorrow.</p>
    <a href="#work">Explore our work &nbsp; →</a>
  </div>
  ${arch}
</section>`,`.grove-hero{display:grid;grid-template-columns:1.1fr 1fr;align-items:center;gap:5%;padding:5% 6% 7%;background:var(--paper)}
.grove-hero small{font-size:10px;letter-spacing:1.6px;font-weight:bold;color:var(--brand)}
.grove-hero h1{font-size:clamp(44px,7.5vw,122px);font-weight:600;line-height:.96;letter-spacing:-.073em;margin:27px 0}
.grove-hero em{font-family:Georgia,serif;font-weight:400;color:var(--brand)}
.grove-hero p{max-width:360px;margin:0 0 28px;color:var(--muted);font-size:clamp(15px,1.5vw,21px)}
.grove-hero a{${btn};background:var(--ink);color:var(--white)}
.grove-hero svg{width:100%;display:block}
@media(max-width:640px){.grove-hero{grid-template-columns:1fr;gap:32px;padding-block:42px}.grove-hero h1{font-size:14vw}}`);
block('Heroes','Centered statement',`<section class="grove-title"><small>FIELDWORK &nbsp; / &nbsp; EST. 2017</small><h1>Good ideas<br>grow together.</h1><a href="#contact">Start a project →</a></section>`,`.grove-title{${pad}text-align:center;background:var(--brand);color:var(--paper)}.grove-title h1{${heading};font-size:clamp(52px,9vw,148px);margin:36px 0}.grove-title a{${btn}}`);
block('Content','Editorial introduction',`<section class="grove-intro" id="about"><small>01 &nbsp; / &nbsp; WHO WE ARE</small><div><h2>Small team. Broad horizons.</h2><p>From Lusaka to the world, we work closely with founders, communities and creative teams. Our process begins with a conversation.</p></div></section>`,`.grove-intro{${pad}display:flex;gap:5%;flex-wrap:wrap;background:var(--brand);color:var(--paper)}.grove-intro>div{flex:2 1 340px}.grove-intro small{flex:1 0 160px;letter-spacing:2px;margin-bottom:24px}.grove-intro h2{${heading}}.grove-intro p{font-size:20px;max-width:560px}`);
block('Content','Three services',`<section class="grove-grid" id="work"><h2>What we do</h2><div>${['Brand strategy','Visual identity','Digital design'].map((x,i)=>`<article><b>0${i+1} /</b><h3>${x}</h3><p>${['Find a clear position and a voice that sounds like you.','Build a flexible visual language for every touchpoint.','Turn a complex idea into a simple, useful experience.'][i]}</p></article>`).join('')}</div></section>`,`.grove-grid{${pad}background:var(--surface)}.grove-grid h2{${heading}}.grove-grid>div{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(205px,100%),1fr));gap:16px}.grove-grid article{background:var(--paper);border-radius:16px;padding:30px}.grove-grid article:nth-child(2){background:var(--accent)}.grove-grid h3{font-size:23px;margin:44px 0 10px;letter-spacing:-.8px}`);
block('Content','Frequently asked questions',`<section class="grove-faq"><h2>Common questions</h2><details open><summary>Where are you based?</summary><p>Our studio is in Lusaka. We work with teams everywhere.</p></details><details><summary>How do we start?</summary><p>Send a short brief with your goals and timeline.</p></details><details><summary>Do you work with small teams?</summary><p>Yes. We work with teams of every size.</p></details></section>`,`.grove-faq{${pad}max-width:960px;margin:auto}.grove-faq h2{${heading}}.grove-faq details{border-top:1px solid var(--muted);padding:20px 0}.grove-faq summary{cursor:pointer;font-size:20px;font-weight:600}`);
block('Content','Text column','<article class="grove-copy"><h2>Our story</h2><p>Every project has a beginning. Tell your readers what led you here and why it matters.</p><p>Add a second paragraph or edit the HTML to make this section your own.</p></article>',`.grove-copy{${pad}max-width:880px;margin:auto;font:20px/1.7 Georgia,serif}.grove-copy h2{${heading}}`);
const placeholder = 'data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 530"><rect width="800" height="530" fill="#e8dbbb"/><circle cx="550" cy="190" r="95" fill="#f78b5c"/><path d="M0 200Q230 215 500 530H0" fill="#416958"/><path d="M0 530Q442 250 800 278V530" fill="#18382f"/></svg>');
block('Media','Image and caption',`<figure class="grove-photo"><img src="${placeholder}" alt="Hills at sunset"><figcaption>Field notes · Select the image to replace it.</figcaption></figure>`,'.grove-photo{padding:4% 6%;margin:0}.grove-photo img{width:100%;max-height:650px;object-fit:cover;border-radius:18px}.grove-photo figcaption{color:var(--muted);font-size:14px}');
block('Media','Gallery pair',`<div class="grove-gallery"><img src="${placeholder}" alt="First project"><img src="${placeholder}" alt="Second project"></div>`,'.grove-gallery{display:grid;grid-template-columns:1fr 1fr;gap:18px;padding:5%}.grove-gallery img{width:100%;border-radius:12px}.grove-gallery img+img{transform:scaleX(-1)}@media(max-width:520px){.grove-gallery{grid-template-columns:1fr}}');
block('Social proof','Key numbers','<section class="grove-figures"><div><b>12</b>Countries</div><div><b>84</b>Projects delivered</div><div><b>9</b>Years in practice</div></section>',`.grove-figures{${pad}display:flex;justify-content:space-between;flex-wrap:wrap;gap:28px;background:var(--accent)}.grove-figures b{display:block;font-size:clamp(50px,7vw,100px);letter-spacing:-.05em;line-height:1.1}`);
block('Social proof','Client quote','<figure class="grove-quote"><blockquote>“They understood what mattered to us and made it visible.”</blockquote><figcaption>Katongo Banda &nbsp; / &nbsp; Founder, Studio Nine</figcaption></figure>',`.grove-quote{${pad}margin:0;text-align:center;background:var(--surface)}.grove-quote blockquote{font:italic clamp(30px,4vw,60px)/1.14 Georgia;max-width:830px;margin:0 auto 30px}`);
block('Contact','Contact banner','<section class="grove-hello" id="contact"><h2>Have an idea?</h2><a href="mailto:hello@example.com">Let’s talk →</a></section>',`.grove-hello{${pad}background:var(--accent);display:flex;align-items:center;justify-content:space-between;gap:24px;flex-wrap:wrap}.grove-hello h2{${heading};margin:0}.grove-hello a{${btn};background:var(--ink);color:var(--paper)}`);
block('Contact','Reveal email','<div class="grove-email"><span>hello@example.com</span><button type="button">Show email</button></div>','.grove-email{padding:50px 6%;background:var(--surface)}.grove-email span{display:none;margin-right:20px}.grove-email button{border:1px solid var(--brand);border-radius:40px;padding:12px 24px;background:var(--white)}',`document.querySelectorAll('.grove-email button').forEach(button => {
  button.onclick = () => {
    button.previousElementSibling.style.display = 'inline';
    button.hidden = true;
  };
});`);
block('Navigation','Simple footer',`<footer class="grove-footer"><strong>${mark} Fieldwork</strong><span>© 2026 Fieldwork Studio</span><a href="#top">Back to top ↑</a></footer>`,'.grove-footer{padding:44px 6%;display:flex;flex-wrap:wrap;gap:24px;align-items:center;justify-content:space-between;background:var(--ink);color:var(--paper)}.grove-footer strong{display:flex;gap:9px;align-items:center;font-size:22px}.grove-footer span,.grove-footer a{font-size:14px}');
// Each template carries its own scoped styles when inserted into a page.
const row='display:flex;align-items:center;justify-content:space-between;gap:18px;flex-wrap:wrap';
const grid='display:grid;gap:20px;grid-template-columns:repeat(auto-fit,minmax(min(100%,215px),1fr))';
const links=labels=>labels.split('|').map(label=>`<a href="#${label.toLowerCase().replace(/\W+/g,'-')}">${label}</a>`).join(' ');
const nav=labels=>`<nav>${links(labels)}</nav>`;
const cta=label=>`<a class="action" href="#contact">${label} ↗</a>`;
function template(category,name,content,css='',tone='paper',tag='section'){
 const key='tp-'+name.toLowerCase().replace(/\W+/g,'-');
 const dark=['ink','brand'].includes(tone);
 const base=`&{background:var(--${tone});color:var(--${dark?'paper':'ink'});overflow-wrap:anywhere;padding:${tag==='header'?'20px':tag==='footer'?'48px':'clamp(36px,6vw,90px)'} 6%}
 & nav,& .line{${row}} & nav{justify-content:flex-start;gap:12px 22px;font-size:14px}
 & a{text-decoration:none} & a:hover{text-decoration:underline}
 & .action{${btn};background:var(--${dark?'accent':'ink'});color:var(--${dark?'ink':'paper'})}
 & .grid{${grid}} & h2{${heading};font-size:clamp(30px,4vw,60px)}
 & small{font-weight:700;letter-spacing:.1em;text-transform:uppercase}
 & hr{border:none;border-top:1px solid currentColor;opacity:.26;margin:28px 0}
 & .logo{display:inline-flex;align-items:center;gap:9px;font-weight:800;font-size:24px;letter-spacing:-.04em}
 & p{max-width:56ch}`;
 block(category,name,`<${tag} class="${key}">${content}</${tag}>`,(base+css).replaceAll('&','.'+key));
}
const logo=brand=>`<a class="logo" href="/">${mark}${brand}</a>`;
const head=(name,html,css='',tone)=>template('Headers',name,html,css,tone,'header');
const foot=(name,html,css='',tone='ink')=>template('Footers',name,html,css,tone,'footer');
const line=html=>`<div class="line">${html}</div>`;
const center='&{text-align:center}& nav,& .line{justify-content:center}& p{margin-inline:auto}';
const serif='font-family:Georgia,serif;font-weight:400';
const brand=logo('Fieldwork');
const social=nav('Instagram|LinkedIn|YouTube');
const legal=nav('Privacy|Terms|Accessibility');
const contact='<a href="mailto:hello@example.com">hello@example.com</a>';
const year='© 2026 Fieldwork';
head('Split menu',line(nav('Store|Collections')+logo('FORM')+nav('Account|Bag (0)')),'& .logo{letter-spacing:.18em}&{border-bottom:1px solid}');
head('News masthead',line('<small>Saturday edition</small><b>Capital Post</b>'+links('Subscribe'))+'<hr>'+nav('Latest|Local|Business|Technology|Culture|Sport'),center+`& b{${serif};font-size:clamp(36px,6vw,78px);letter-spacing:-.07em}& hr{margin:15px 0}`);
head('Shop announcement','<aside>Free delivery on orders over K500</aside>'+line(logo('Market')+nav('New in|Living|Gifts|Sale')+links('Basket →')),'& aside{text-align:center;background:var(--accent);margin:-20px -6.8% 16px;padding:8px;font-size:14px}','white');
head('Agency bold',line(logo('Index®')+nav('Work|Studio|Insights')+cta('Hire us')),'& .logo{font-size:36px}','accent');
head('Restaurant menu',logo('Olive & Fig')+'<hr>'+line(nav('Our menu|Events|Location')+cta('Book a table')),center+`& .logo{${serif};font-size:44px;font-style:italic}& hr{margin:14px}`,'brand');
head('University portal',line(logo('Hillcrest College')+nav('Students|Staff|Alumni'))+'<hr>'+line(nav('Study|Research|Campus life|About')+cta('Apply now')),'& hr{margin:16px 0}& .logo{font-family:Georgia,serif}','ink');
head('Compact dropdown',line(brand+'<details><summary>Menu ☰</summary>'+nav('About|Projects|Journal|Contact')+'</details>'),'& summary{cursor:pointer;font-weight:bold;text-align:right}& details[open] nav{margin-top:16px;display:grid}');
head('Conference date',line(logo('Build / 27')+'<small>Lusaka · 12 June</small>'+cta('Get tickets'))+nav('Speakers|Schedule|Venue|Sponsors'),'& nav{border-top:1px solid;padding-top:15px;margin-top:16px}& .logo{font-size:32px}','warm');
head('Centered boutique',logo('Maison')+nav('Clothing|Accessories|Our story|Visit'),center+'& nav{margin-top:20px}& .logo{text-transform:uppercase;letter-spacing:.28em}','surface');
head('Medical helpline',line('<small>Open daily · 08–18</small><a href="tel:+260000000000">Call our clinic ↗</a>')+'<hr>'+line(logo('Care+')+nav('Services|Our doctors')+cta('Appointments')),'& hr{margin:12px 0}','surface');
head('Documentation trail',line(logo('Toolkit')+nav('Docs|Examples|Releases'))+'<hr>'+nav('Home|/ Guides|/ Installation'),'& hr{margin:12px 0}& nav:last-child{opacity:.8}','brand');
head('Floating pill',line(brand+nav('Features|Pricing')+cta('Start free')),'& .line{background:var(--paper);border-radius:38px;padding:12px 18px 12px 28px;box-shadow:0 8px 18px #0001}','surface');
head('Portfolio minimal',line('<strong>Chanda Mwila<br>Independent designer</strong>'+nav('Selected work|CV|Email ↗')),'&{border-top:6px solid}& strong{line-height:1.2}');
head('Search directory',line(logo('Explore')+'<form action="/" method="get"><input type="search" aria-label="Search" name="q" placeholder="Find a listing"><button>Search</button></form>'+links('Sign in')),'& form{display:flex;flex-wrap:wrap;gap:6px}& input,& button{max-width:100%;padding:10px;border:0;border-radius:8px}& button{background:var(--accent)}','brand');
head('Nonprofit donation',line(logo('Together')+nav('Our mission|Stories|Get involved')+cta('Donate')),'& .action{border-radius:4px;background:var(--brand);color:var(--paper)}','white');
const col=(title,labels)=>`<div><b>${title}</b>${nav(labels)}</div>`;
const columns='& .grid nav{display:grid;gap:9px;margin-top:15px}';
const end='<hr>'+line(year+legal);
foot('Sitemap columns',`<div class="grid">${brand}${col('Company','About|Jobs|Press')}${col('Explore','Projects|Journal|Studio')}${col('Help','FAQ|Contact|Support')}</div>`+end,columns);
foot('Oversize wordmark',line(social+contact)+'<div class="word">Fieldwork.</div>'+line(year+links('Back to top ↑')),'& .word{font-size:19vw;letter-spacing:-.08em;line-height:1.3;font-weight:800}','accent');
foot('Studio invitation','<small>Available for projects</small><h2>Let’s work together.</h2>'+cta('Start a conversation')+end,'& h2{margin-top:20px}','brand');
foot('Address card',line(brand+'<address>24 Garden Avenue<br>Lusaka, Zambia</address>'+contact)+end,'& address{font-style:normal}','surface');
foot('Centered social',brand+'<p>Independent design from Lusaka.</p>'+social+'<hr>'+year,center);
foot('Legal strip',line(year+legal),'&{padding-block:20px;font-size:13px;border-top:1px solid}','paper');
foot('Opening hours',`<div class="grid">${logo('Olive & Fig')}<div><b>Kitchen hours</b><p>Tue – Sat · 11–22<br>Sun · 11–16</p></div><div><b>Visit us</b><p>18 Palm Street</p>${links('Get directions ↗')}</div></div>`,'','warm');
foot('Shop support',line(logo('Market')+social)+`<hr><div class="grid">${col('Orders','Track order|Returns|Shipping')}${col('Shopping','Gift cards|Size guide|Stores')}${col('Help','Email us|FAQs|Care guide')}</div><hr>`+line('© Market'+links('Zambia · ZMW')),columns,'paper');
foot('Editorial subscription',line('<h2>Letters from the studio</h2><a class="action" href="mailto:hello@example.com?subject=Subscribe">Join by email ↗</a>')+end,`& h2{${serif}}`,'surface');
foot('Back to top',line(brand+'<a href="#" aria-label="Back to top">↑</a>')+'<hr>'+social,'& .line>a:last-child{border:1px solid;border-radius:50%;padding:12px 20px;font-size:22px}','brand');
foot('App download',line('<div><small>Take us along</small><h2>Get the app</h2></div>'+nav('App Store ↗|Google Play ↗'))+end,'& .line:first-child a{padding:12px 24px;border:1px solid;border-radius:10px}');
foot('Community links',`<div class="grid"><div>${logo('Together')}<p>Small actions, lasting change.</p></div>${col('Get involved','Volunteer|Partner|Fundraise')}<div>${cta('Give today')}</div></div>`+end,columns,'brand');
foot('Developer resources',line(logo('Toolkit')+'<small>● Systems online</small>')+'<hr>'+line(nav('Documentation|API|Changelog|GitHub')+links('Report an issue ↗')),'&{font-family:monospace}& small{color:var(--accent)}');
foot('Portfolio signature','<h2>Chanda Mwila</h2>'+line(contact+social),`& h2{${serif};font-style:italic;border-bottom:1px solid;padding-bottom:24px}`,'paper');
const section=(name,html,css='',tone)=>template('Page sections',name,html,css,tone);
const cards=(items)=>'<div class="grid">'+items.map(([title,copy],i)=>`<article><small>0${i+1}</small><h3>${title}</h3><p>${copy}</p></article>`).join('')+'</div>';
const tile='& article{background:var(--paper);padding:26px;border-radius:16px}& h3{font-size:24px}';
section('Process steps','<h2>How it works</h2>'+cards([['Meet','Tell us what you want to change.'],['Sketch','Explore options together.'],['Build','Test and refine your favourite idea.'],['Launch','Share the finished work.']]),'& article{border-top:2px solid;padding:16px 0}& small{color:var(--brand)}');
section('Pricing cards','<h2>Choose your plan</h2>'+cards([['Starter','K99 / month'],['Studio','K249 / month'],['Business','K599 / month']]).replaceAll('</article>',cta('Choose plan')+'</article>'),tile+'& article:nth-child(2){background:var(--accent)}& p{font-size:22px}','surface');
section('Team directory','<h2>Meet the team</h2>'+cards([['Maya Phiri','Creative director'],['Isaac Banda','Product designer'],['Lina Zulu','Developer']]),'& small{display:grid;place-items:center;width:90px;height:90px;background:var(--accent);border-radius:50%;font-size:26px}& article:nth-child(2) small{background:var(--warm)}');
section('Article cards',line('<h2>From the journal</h2>'+links('All stories ↗'))+cards([['Design for small screens','6 min read'],['Inside our workshop','3 min read'],['A new chapter','5 min read']]).replaceAll('</article>',links('Read article →')+'</article>'),tile+'& article{border-top:10px solid var(--warm)}','surface');
section('Careers vacancies','<h2>Open roles</h2>'+['Product designer','Project manager','Web developer'].map(job=>'<hr>'+line(`<h3>${job}</h3><span>Full time · Lusaka</span>`+cta('Apply'))).join(''),'','brand');
section('Event agenda','<h2>Today’s programme</h2>'+['09:00|Doors open','10:00|Opening keynote','11:30|Design workshop','13:00|Networking lunch'].map(x=>'<hr>'+line('<time>'+x.replace('|','</time><strong>')+'</strong>')).join(''),'& strong{font-size:22px}','surface');
section('History timeline','<h2>Our story</h2>'+cards([['2014','Started in a small shared office.'],['2019','Opened our first studio.'],['2026','Welcomed our 20th teammate.']]),'& article{border-left:3px solid var(--accent);padding-left:24px}& small{display:none}& h3{font-size:32px}','ink');
section('Partners logo wall','<small>Our partners</small><hr>'+line(['North®','Circle','FORM','studio/28','Wave'].map(n=>`<strong>${n}</strong>`).join('')),'& strong{font-size:clamp(24px,3vw,40px);letter-spacing:-.06em}& strong:nth-child(even){font-family:Georgia,serif}','surface');
section('Mission split',`<div class="grid"><h2>What we stand for</h2><div><p>We help local businesses reach more people with thoughtful design.</p>${cta('Our work')}</div></div>`,'& p{font-size:24px;margin-top:0}','accent');
section('Restaurant specials','<h2>Today’s menu</h2>'+['Roast pumpkin soup|K85','Grilled bream|K165','Mango sorbet|K65'].map(x=>'<hr>'+line('<b>'+x.replace('|','</b><strong>')+'</strong>')).join(''),`& b,& h2{${serif};font-style:italic}& b{font-size:24px}`,'brand');
section('Testimonials grid','<h2>Client voices</h2>'+cards([['“Clear and practical.”','Amina · Operations'],['“We launched early.”','John · Founder'],['“Our team loves it.”','Ruth · Marketing']]),tile+`& small{display:none}& h3{${serif}}`,'surface');
section('Announcement ribbon',line('<b>Applications close on 30 June</b>'+links('Apply now ↗')),'&{padding-block:16px}','warm');
section('Contact directory','<h2>Get in touch</h2>'+cards([['Sales','sales@example.com'],['Support','help@example.com'],['Visit','18 Garden Road, Lusaka']]),'& article{border-top:1px solid;padding-top:20px}','brand');
section('Feature illustration',`<div class="grid"><div>${arch}</div><div><small>Our approach</small><h2>Room to grow</h2><p>Start small and expand at your own pace.</p>${cta('Discover more')}</div></div>`,'& svg{display:block;width:85%;max-height:380px;margin:auto}& .grid{align-items:center}');
section('Newsletter spotlight','<h2>Stay in the loop</h2><p>One monthly note with new resources and upcoming events.</p><a class="action" href="mailto:hello@example.com?subject=Newsletter">Request updates ↗</a>',center,'ink');
section('Services directory','<h2>Explore our work</h2>'+nav('Brand strategy ↗|Product design ↗|Development ↗|Photography ↗'),'& nav{display:grid}& a{font-size:clamp(24px,4vw,54px);border-bottom:1px solid;padding:10px 0}');
section('Project case study','<small>Case study / 01</small><h2>Market Square</h2>'+line('<p>A neighbourhood marketplace finds a new audience online.</p>'+cta('View project'))+'<hr>'+line('<b>Retail</b><b>Identity + ecommerce</b><b>2026</b>'),'& p{font-size:22px}','warm');
section('Course outline','<h2>What you’ll learn</h2>'+['Getting started|Set up a local project.','Design basics|Combine colour and type.','Going live|Test and publish your first page.'].map(x=>'<details><summary>'+x.replace('|','</summary><p>')+'</p></details>').join(''),'& details{padding:20px;border-bottom:1px solid}& summary{cursor:pointer;font-size:20px;font-weight:bold}','surface');
function table(name,title,headings,rows,extra='',tone='paper'){
 const cells=(r,head)=>r.split('|').map((v,i)=>head?`<th scope="col">${v}</th>`:i?`<td>${v}</td>`:`<th scope="row">${v}</th>`).join('');
 template('Tables',name,`<div tabindex="0" role="region" aria-label="${title}"><table><caption>${title}</caption><thead><tr>${cells(headings,true)}</tr></thead><tbody>${rows.map(r=>`<tr>${cells(r,false)}</tr>`).join('')}</tbody></table></div>`,
 '&>div{overflow:auto}& table{border-collapse:collapse;width:100%;text-align:left;white-space:nowrap}& caption{text-align:left;font-size:26px;font-weight:700;padding-bottom:18px}& th,& td{padding:14px;border-bottom:1px solid var(--muted)}& thead{background:var(--ink);color:var(--paper)}'+extra,tone);
}
table('Plan comparison','Compare plans','Feature|Free|Studio|Pro',['Projects|1|10|Unlimited','Team seats|1|3|12','Custom domains|—|Included|Included','Monthly fee|K0|K150|K450'],'& tbody :nth-child(3){background:var(--accent)}');
table('Striped price list','Service rates','Service|Duration|Fee',['Consultation|1 hour|K250','Workshop|Half day|K900','Training|Full day|K1,600'],'& tbody tr:nth-child(even){background:var(--surface)}& tr>:last-child{text-align:right}');
table('Class timetable','Weekly classes','Time|Monday|Tuesday|Wednesday|Thursday|Friday',['08:00|English|Maths|Biology|English|Music','10:00|Geography|Art|History|Physics|Maths','12:00|Lunch|Lunch|Lunch|Lunch|Lunch','13:00|Sport|Science|Art|IT|Clubs'],'& td,& th{border:1px solid var(--muted)}& tbody tr:nth-child(3){background:var(--accent)}');
table('Product specifications','Technical details','Property|Value',['Display|13 inches','Weight|1.2 kg','Storage|512 GB','Warranty|2 years'],'& tbody th{background:var(--surface)}');
table('Order status','Recent orders','Order|Customer|Status|Amount',['#134|S. Phiri|Paid|K420','#135|C. Banda|Pending|K375','#136|M. Zulu|Paid|K610'],'& td:nth-child(3){font-weight:bold;color:var(--brand)}& tbody tr:nth-child(2) td:nth-child(3){background:var(--warm)}','white');
table('League standings','League standings','Club|P|W|D|L|Pts',['Eagles|8|6|1|1|19','Lions|8|5|2|1|17','Stars|8|4|2|2|14'],'& tbody tr:first-child{color:var(--accent)}& td{text-align:center}','brand');
table('Branch directory','Find a branch','Location|Hours|Address',['Lusaka|08–17|14 Main Road','Ndola|08–16|5 Lake Drive','Kitwe|09–17|3 Oak Street'],'& thead{background:var(--brand)}');
table('Financial report','Quarterly results','Quarter|Revenue|Costs|Profit',['Q1|K34,000|K20,000|K14,000','Q2|K40,000|K21,000|K19,000','Total|K74,000|K41,000|K33,000'],'& tr>*:not(:first-child){text-align:right;font-variant-numeric:tabular-nums}& tbody tr:last-child{font-weight:bold;background:var(--accent)}');

block('Custom','Custom HTML','<div style="padding:48px"><h2>Your custom block</h2><p>Select Code to paste HTML, CSS and JavaScript.</p></div>');
window.ThunderPageBlocks = list;
})();
