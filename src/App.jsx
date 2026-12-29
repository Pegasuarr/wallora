import { useEffect, useMemo, useState } from "react";
import { Routes, Route, Link, NavLink, useNavigate, useParams } from "react-router-dom";
import { supabase, isConfigured } from "./lib/supabase";
import { downloadWallpaperPdf } from "./lib/pdf";
import { Search, Shield, ImagePlus, FolderPlus, LayoutDashboard, LogOut, Trash2, Pencil, Download, ArrowLeft, X, Menu, Sparkles } from "lucide-react";

const demoCategories = ["C-Drama","K-Drama","Anime","Historical","Modern","Fantasy","Romance","School"];
const demo = [
  {id:"d1",title:"Moonlit Palace",description:"A dreamy historical fantasy wallpaper.",image_url:"https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=1200",categories:[{name:"C-Drama"},{name:"Historical"},{name:"Fantasy"}]},
  {id:"d2",title:"Quiet City Evening",description:"A calm modern city mood.",image_url:"https://images.unsplash.com/photo-1519608487953-e999c86e7455?w=1200",categories:[{name:"K-Drama"},{name:"Modern"}]},
  {id:"d3",title:"Anime Sky",description:"A beautiful anime-inspired sky.",image_url:"https://images.unsplash.com/photo-1470252649378-9c29740c9fa8?w=1200",categories:[{name:"Anime"},{name:"Fantasy"}]},
  {id:"d4",title:"Golden Hour",description:"Warm cinematic scenery.",image_url:"https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?w=1200",categories:[{name:"C-Drama"},{name:"Romance"}]},
  {id:"d5",title:"Mountain Dream",description:"A peaceful landscape for your screen.",image_url:"https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=1200",categories:[{name:"Anime"},{name:"Fantasy"}]},
  {id:"d6",title:"Seoul Nights",description:"A city-night aesthetic.",image_url:"https://images.unsplash.com/photo-1519501025264-65ba15a82390?w=1200",categories:[{name:"K-Drama"},{name:"Modern"}]}
];

function App() {
  const [categories,setCategories] = useState([]);
  const [wallpapers,setWallpapers] = useState([]);
  const [session,setSession] = useState(null);
  const [loading,setLoading] = useState(true);

  async function refresh() {
    if (!supabase) { setCategories(demoCategories.map((name,i)=>({id:`demo-${i}`,name}))); setWallpapers(demo); setLoading(false); return; }
    const [{data:cats,error:ce},{data:items,error:ie}] = await Promise.all([
      supabase.from("categories").select("*").order("name"),
      supabase.from("wallpapers").select("*, wallpaper_categories(category_id, categories(id,name))").order("created_at",{ascending:false})
    ]);
    if (ce) console.error(ce); if (ie) console.error(ie);
    setCategories(cats || []);
    setWallpapers((items || []).map(x=>({...x,categories:(x.wallpaper_categories||[]).map(y=>y.categories).filter(Boolean)})));
    setLoading(false);
  }
  useEffect(()=>{ refresh(); if(supabase){supabase.auth.getSession().then(({data})=>setSession(data.session)); const {data:{subscription}}=supabase.auth.onAuthStateChange((_e,s)=>setSession(s)); return ()=>subscription.unsubscribe();}},[]);
  return <div className="app"><Header session={session}/><Routes>
    <Route path="/" element={<Gallery wallpapers={wallpapers} categories={categories} loading={loading}/>}/>
    <Route path="/wallpaper/:id" element={<Detail wallpapers={wallpapers}/>}/>
    <Route path="/admin/login" element={<Login/>}/>
    <Route path="/admin/*" element={<Admin session={session} categories={categories} wallpapers={wallpapers} refresh={refresh}/>}/>
  </Routes><footer>WALLORA <span>· Your screen, your favorite worlds.</span></footer></div>;
}
function Header({session}) { return <header className="header"><Link className="brand" to="/"><span className="brand-icon"><Sparkles size={18}/></span> WALLORA</Link><nav><NavLink to="/">Explore</NavLink><NavLink to="/admin">Admin</NavLink></nav><Link className="admin-pill" to={session?"/admin":"/admin/login"}><Shield size={15}/> {session?"Dashboard":"Admin login"}</Link></header>; }
function Gallery({wallpapers,categories,loading}) {
  const [query,setQuery]=useState(""); const [active,setActive]=useState("All");
  const filtered=useMemo(()=>wallpapers.filter(w=>(active==="All"||w.categories?.some(c=>c.name===active))&&(`${w.title} ${w.description||""} ${w.categories?.map(c=>c.name).join(" ")}`.toLowerCase().includes(query.toLowerCase()))),[wallpapers,active,query]);
  return <main className="container"><section className="hero"><div className="eyebrow"><Sparkles size={14}/> THE WALLPAPER COLLECTION</div><h1>Your screen.<br/><em>Your favorite worlds.</em></h1><p>Discover wallpapers inspired by C-Dramas, K-Dramas, anime and the worlds you love.</p><div className="search"><Search size={19}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search wallpapers, genres, moods..."/></div></section>
    <div className="section-head"><div><div className="eyebrow">BROWSE COLLECTION</div><h2>Find your atmosphere</h2></div><span className="muted">{filtered.length} wallpapers</span></div>
    <div className="chips"><button className={active==="All"?"chip active":"chip"} onClick={()=>setActive("All")}>All</button>{categories.map(c=><button key={c.id} className={active===c.name?"chip active":"chip"} onClick={()=>setActive(c.name)}>{c.name}</button>)}</div>
    {loading?<div className="empty">Loading wallpapers…</div>:filtered.length?<div className="wall-grid">{filtered.map(w=><Link className="wall-card" to={`/wallpaper/${w.id}`} key={w.id}><div className="wall-image"><img src={w.image_url} loading="lazy"/><span className="view-label">View wallpaper ↗</span></div><div className="wall-info"><h3>{w.title}</h3><div className="tags">{w.categories?.slice(0,3).map(c=><span key={c.id||c.name}>{c.name}</span>)}</div></div></Link>)}</div>:<div className="empty">No wallpapers found. Try another search or category.</div>}
  </main>;
}
function Detail({wallpapers}) {
  const {id}=useParams(); const item=wallpapers.find(w=>String(w.id)===id); const [device,setDevice]=useState("phone"); const [busy,setBusy]=useState(false);
  if(!item)return <main className="container"><Link to="/" className="back"><ArrowLeft size={16}/> Back to gallery</Link><div className="empty">Wallpaper not found.</div></main>;
  const variants=item.variants||{};
  async function download(){try{setBusy(true);const url=variants[device]||item.image_url;await downloadWallpaperPdf(url,item.title,device);}catch(e){alert("Could not create the PDF. Check that the image URL allows downloads (CORS).");console.error(e);}finally{setBusy(false);}}
  return <main className="container detail"><Link to="/" className="back"><ArrowLeft size={16}/> Back to gallery</Link><div className="detail-layout"><div className="detail-preview"><img src={item.image_url}/></div><div className="detail-copy"><div className="eyebrow">WALLPAPER DETAILS</div><h1>{item.title}</h1><p>{item.description||"A wallpaper selected for your screen."}</p><div className="tags">{item.categories?.map(c=><span key={c.id||c.name}>{c.name}</span>)}</div><div className="download-panel"><h3><Download size={18}/> Download for your device</h3><label>Choose device</label><select value={device} onChange={e=>setDevice(e.target.value)}><option value="phone">Phone</option><option value="watch">Smartwatch</option><option value="tablet">iPad / Tablet</option><option value="laptop">Laptop</option><option value="monitor">Desktop monitor</option></select><button className="primary wide" disabled={busy} onClick={download}>{busy?"Preparing PDF…":<><Download size={17}/> Download wallpaper PDF</>}</button><small>Creates a PDF page sized for the selected device. Choose a device-specific image variant when available.</small></div></div></div></main>;
}
function Login(){const [email,setEmail]=useState("");const [password,setPassword]=useState("");const [error,setError]=useState("");const [busy,setBusy]=useState(false);const nav=useNavigate();
 async function submit(e){e.preventDefault();if(!supabase){setError("Connect Supabase first. See README.md.");return;}setBusy(true);setError("");const {error}=await supabase.auth.signInWithPassword({email,password});setBusy(false);if(error)setError(error.message);else nav("/admin");}
 return <main className="login-wrap"><form className="login-card" onSubmit={submit}><div className="eyebrow">PRIVATE AREA</div><h1>Admin login</h1><p>Sign in to manage your wallpaper gallery.</p><label>Email</label><input required type="email" value={email} onChange={e=>setEmail(e.target.value)}/><label>Password</label><input required type="password" value={password} onChange={e=>setPassword(e.target.value)}/>{error&&<div className="error">{error}</div>}<button className="primary wide" disabled={busy}>{busy?"Signing in…":"Sign in"}</button><Link className="back" to="/">← Return to website</Link></form></main>;
}
function Admin({session,categories,wallpapers,refresh}) {
 const nav=useNavigate(); const [tab,setTab]=useState("overview");
 useEffect(()=>{if(!session)nav("/admin/login");},[session,nav]);
 if(!session)return null;
 async function logout(){await supabase.auth.signOut();nav("/");}
 return <main className="admin-shell"><aside className="sidebar"><div className="side-title"><LayoutDashboard/> Admin panel</div><button className={tab==="overview"?"side-active":""} onClick={()=>setTab("overview")}><LayoutDashboard size={17}/> Overview</button><button className={tab==="upload"?"side-active":""} onClick={()=>setTab("upload")}><ImagePlus size={17}/> Import wallpapers</button><button className={tab==="wallpapers"?"side-active":""} onClick={()=>setTab("wallpapers")}><Download size={17}/> Wallpapers</button><button className={tab==="categories"?"side-active":""} onClick={()=>setTab("categories")}><FolderPlus size={17}/> Categories</button><button onClick={logout}><LogOut size={17}/> Sign out</button></aside><section className="admin-content">{tab==="overview"?<><div className="eyebrow">CONTROL CENTER</div><h1>Welcome back.</h1><p className="muted">Manage your WALLORA collection from one place.</p><div className="stats"><div className="stat"><span>Wallpapers</span><b>{wallpapers.length}</b></div><div className="stat"><span>Categories</span><b>{categories.length}</b></div></div><div className="admin-tip">Tip: Add categories first, then import wallpapers and assign one or more categories.</div></>:tab==="categories"?<CategoryManager categories={categories} refresh={refresh}/>:tab==="upload"?<UploadManager categories={categories} refresh={refresh}/>:<WallpaperManager wallpapers={wallpapers} refresh={refresh}/>}</section></main>;
}
function CategoryManager({categories,refresh}) {
 const [name,setName]=useState("");const [edit,setEdit]=useState(null);const [busy,setBusy]=useState(false);const [error,setError]=useState("");
 async function save(e){e.preventDefault();if(!name.trim())return;setBusy(true);setError("");let result=edit?await supabase.from("categories").update({name:name.trim()}).eq("id",edit):await supabase.from("categories").insert({name:name.trim()});setBusy(false);if(result.error)setError(result.error.message);else{setName("");setEdit(null);refresh();}}
 async function remove(id){if(!confirm("Delete this category? Wallpapers will remain, but this category will be unlinked."))return;const {error}=await supabase.from("categories").delete().eq("id",id);if(error)setError(error.message);else refresh();}
 return <><div className="eyebrow">ORGANIZE YOUR GALLERY</div><h1>Categories</h1><p className="muted">Create or rename categories here. No coding needed.</p><form className="inline-form" onSubmit={save}><input value={name} onChange={e=>setName(e.target.value)} placeholder="e.g. Wuxia, Xianxia, Historical" required/><button className="primary" disabled={busy}>{edit?"Save changes":"Add category"}</button>{edit&&<button type="button" className="secondary" onClick={()=>{setEdit(null);setName("")}}>Cancel</button>}</form>{error&&<p className="error">{error}</p>}<div className="manage-list">{categories.map(c=><div className="manage-row" key={c.id}><span><FolderPlus size={17}/>{c.name}</span><div><button className="icon-btn" onClick={()=>{setEdit(c.id);setName(c.name)}} title="Rename"><Pencil size={16}/></button><button className="icon-btn danger" onClick={()=>remove(c.id)} title="Delete"><Trash2 size={16}/></button></div></div>)}</div></>;
}
function UploadManager({categories,refresh}) {
 const [files,setFiles]=useState([]);const [title,setTitle]=useState("");const [description,setDescription]=useState("");const [selected,setSelected]=useState([]);const [busy,setBusy]=useState(false);const [message,setMessage]=useState("");
 function toggle(id){setSelected(s=>s.includes(id)?s.filter(x=>x!==id):[...s,id]);}
 async function upload(e){e.preventDefault();if(!files.length)return;if(!categories.length){setMessage("Create at least one category first.");return;}setBusy(true);setMessage("");let done=0;
  for(const file of files){const safe=file.name.replace(/[^a-zA-Z0-9._-]/g,"-");const path=`${crypto.randomUUID()}-${safe}`;const up=await supabase.storage.from("wallpapers").upload(path,file,{upsert:false});
   if(up.error){setMessage(`Upload stopped: ${up.error.message}`);break;}
   const {data:pub}=supabase.storage.from("wallpapers").getPublicUrl(path);
   const itemTitle=files.length===1&&title.trim()?title.trim():file.name.replace(/\.[^.]+$/,"");
   const ins=await supabase.from("wallpapers").insert({title:itemTitle,description,image_url:pub.publicUrl,storage_path:path}).select().single();
   if(ins.error){setMessage(`Image uploaded but record failed: ${ins.error.message}`);break;}
   if(selected.length){const links=selected.map(category_id=>({wallpaper_id:ins.data.id,category_id}));const link=await supabase.from("wallpaper_categories").insert(links);if(link.error){setMessage(`Wallpaper saved, category linking failed: ${link.error.message}`);break;}}
   done++;
  }
  if(done===files.length)setMessage(`${done} wallpaper(s) imported successfully.`);setBusy(false);setFiles([]);setTitle("");setDescription("");refresh();
 }
 return <><div className="eyebrow">BULK IMAGE IMPORT</div><h1>Import wallpapers</h1><p className="muted">Select several images at once, then assign categories to all of them.</p><form className="upload-form" onSubmit={upload}><label className="dropzone"><ImagePlus size={30}/><b>Choose wallpaper images</b><span>JPG, PNG or WebP · multiple files supported</span><input type="file" accept="image/*" multiple onChange={e=>setFiles([...e.target.files])}/></label>{files.length>0&&<p className="file-count">{files.length} file(s) selected: {files.slice(0,4).map(f=>f.name).join(", ")}{files.length>4?"…":""}</p>}<div className="form-grid"><div><label>Title (used for single image)</label><input value={title} onChange={e=>setTitle(e.target.value)} placeholder="e.g. Moonlit Palace"/></div><div><label>Description</label><input value={description} onChange={e=>setDescription(e.target.value)} placeholder="Optional description"/></div></div><label>Assign categories</label><div className="check-grid">{categories.map(c=><label className="check" key={c.id}><input type="checkbox" checked={selected.includes(c.id)} onChange={()=>toggle(c.id)}/>{c.name}</label>)}</div><button className="primary" disabled={busy||!files.length}>{busy?"Uploading…":`Import ${files.length||""} wallpaper(s)`}</button>{message&&<p className={message.includes("failed")||message.includes("stopped")?"error":"success"}>{message}</p>}</form></>;
}
function WallpaperManager({wallpapers,refresh}) {
 const [error,setError]=useState("");
 async function remove(w){if(!confirm(`Delete "${w.title}"? This cannot be undone.`))return;const {error:e}=await supabase.from("wallpapers").delete().eq("id",w.id);if(e){setError(e.message);return;}if(w.storage_path)await supabase.storage.from("wallpapers").remove([w.storage_path]);refresh();}
 return <><div className="eyebrow">CONTENT LIBRARY</div><h1>Wallpapers</h1><p className="muted">Review and remove wallpapers from your public gallery.</p>{error&&<p className="error">{error}</p>}<div className="admin-wall-list">{wallpapers.map(w=><div className="admin-wall" key={w.id}><img src={w.image_url}/><div><b>{w.title}</b><small>{w.categories?.map(c=>c.name).join(" · ")||"Uncategorized"}</small></div><button className="icon-btn danger" onClick={()=>remove(w)}><Trash2 size={17}/></button></div>)}</div></>;
}
export default App;