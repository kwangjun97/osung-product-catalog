"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { parseProductWorkbook, type ParsedProduct } from "@/lib/excel";
import type { ImportHistory } from "@/lib/types";
import { ArrowLeft, UploadCloud, LogOut, RotateCcw, FileSpreadsheet, ShieldCheck } from "lucide-react";
import Link from "next/link";

export default function AdminPage() {
  const [session,setSession]=useState<any>(null);
  const [email,setEmail]=useState("");
  const [password,setPassword]=useState("");
  const [file,setFile]=useState<File|null>(null);
  const [history,setHistory]=useState<ImportHistory[]>([]);
  const [message,setMessage]=useState("");
  const [messageType,setMessageType]=useState<"success"|"error"|"warn">("success");
  const [busy,setBusy]=useState(false);
  const [preview,setPreview]=useState<{products:ParsedProduct[];warnings:string[];sheetName:string}|null>(null);

  useEffect(()=>{
    supabase.auth.getSession().then(({data})=>setSession(data.session));
    const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,s)=>setSession(s));
    return ()=>subscription.unsubscribe();
  },[]);
  useEffect(()=>{if(session)loadHistory()},[session]);

  async function loadHistory(){
    const {data,error}=await supabase.from("import_history").select("*").order("created_at",{ascending:false}).limit(30);
    if(error){setMessage("업데이트 이력을 불러오지 못했습니다: "+error.message);setMessageType("error");}
    else setHistory((data??[]) as ImportHistory[]);
  }
  async function signIn(e:React.FormEvent){
    e.preventDefault();setBusy(true);setMessage("");
    const {error}=await supabase.auth.signInWithPassword({email,password});
    if(error){setMessage("로그인 실패: "+error.message);setMessageType("error");}
    setBusy(false);
  }
  async function signOut(){await supabase.auth.signOut();setSession(null)}
  async function inspectFile(f:File|null){
    setFile(f);setPreview(null);setMessage("");
    if(!f)return;
    try{
      const parsed=await parseProductWorkbook(f);
      setPreview(parsed);
      setMessage(`${parsed.products.length.toLocaleString()}개 제품 행을 확인했습니다. 시트: ${parsed.sheetName}`);
      setMessageType(parsed.warnings.length?"warn":"success");
    }catch(e:any){setMessage(e.message||"엑셀을 읽지 못했습니다.");setMessageType("error")}
  }
  async function importFile(f:File, parsed?:typeof preview){
    setBusy(true);setMessage("엑셀 업로드 및 데이터 교체를 진행하고 있습니다...");
    try{
      const parsedData=parsed??await parseProductWorkbook(f);
      const safeName=f.name.replace(/[^\w가-힣.-]/g,"_");
      const storagePath=`uploads/${Date.now()}-${safeName}`;
      const {error:uploadError}=await supabase.storage.from("product-imports").upload(storagePath,f,{contentType:f.type||"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",upsert:false});
      if(uploadError)throw uploadError;
      const {data,error}=await supabase.rpc("replace_products_from_excel",{
        p_filename:f.name,p_storage_path:storagePath,p_products:parsedData.products
      });
      if(error)throw error;
      setMessage(`업데이트 완료: ${parsedData.products.length.toLocaleString()}개 제품이 반영되었습니다. 업로드 이력 ID: ${data}`);
      setMessageType("success");setFile(null);setPreview(null);
      const input=document.getElementById("excel-file") as HTMLInputElement|null;if(input)input.value="";
      await loadHistory();
    }catch(e:any){setMessage("업데이트 실패: "+(e.message||"알 수 없는 오류")) ;setMessageType("error")}
    setBusy(false);
  }
  async function restoreVersion(item:ImportHistory){
    if(!confirm(`${item.filename} 버전의 데이터를 현재 홈페이지에 복구할까요?\n현재 데이터는 새 이력으로 보존됩니다.`))return;
    setBusy(true);setMessage("선택한 이전 버전을 불러오고 있습니다...");
    try{
      const {data,error}=await supabase.storage.from("product-imports").download(item.storage_path);
      if(error)throw error;
      if(!data)throw new Error("저장된 엑셀 파일을 찾을 수 없습니다.");
      const file=new File([data],item.filename,{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"});
      await importFile(file);
    }catch(e:any){setMessage("복구 실패: "+(e.message||"알 수 없는 오류"));setMessageType("error");setBusy(false)}
  }

  if(!session)return <main className="adminwrap"><Link href="/" className="muted small" style={{textDecoration:"none"}}><ArrowLeft size={13} style={{display:"inline",verticalAlign:"middle"}}/> 홈페이지로</Link><div className="admincard" style={{maxWidth:460,margin:"28px auto"}}><div className="brand" style={{marginBottom:24}}><div className="brandmark" style={{background:"#10243b",color:"white"}}>OS</div><div><div className="brandname" style={{color:"#10243b"}}>O SUNG RF VINA</div><div className="brandsub" style={{color:"#667789"}}>ADMINISTRATOR</div></div></div><h2>관리자 로그인</h2><p className="muted small">제품 데이터 업로드 및 업데이트 이력 관리를 위한 관리자 전용 페이지입니다.</p><form onSubmit={signIn}><div className="field" style={{marginTop:18}}><label>이메일</label><input type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="관리자 이메일"/></div><div className="field" style={{marginTop:13}}><label>비밀번호</label><input type="password" required value={password} onChange={e=>setPassword(e.target.value)} placeholder="비밀번호"/></div><button className="btn primary" disabled={busy} style={{width:"100%",marginTop:18,height:43}}>{busy?"로그인 중...":"로그인"}</button></form>{message&&<div className={`notice ${messageType}`} style={{marginTop:15}}>{message}</div>}<div className="notice" style={{marginTop:18}}>관리자 계정은 Supabase Auth에서 생성한 뒤 관리자 권한 등록 절차를 완료해야 합니다.</div></div></main>;

  return <main className="adminwrap"><div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:20}}><div><Link href="/" className="muted small" style={{textDecoration:"none"}}><ArrowLeft size={13} style={{display:"inline",verticalAlign:"middle"}}/> 공개 홈페이지</Link><h1 style={{fontSize:25,margin:"12px 0 0"}}>제품 데이터 관리자</h1></div><button className="btn" onClick={signOut}><LogOut size={13} style={{display:"inline",verticalAlign:"middle",marginRight:5}}/>로그아웃</button></div>
    <div className="admincard"><div style={{display:"flex",gap:10,alignItems:"center"}}><ShieldCheck color="#28744e"/><div><h2>제품 엑셀 업데이트</h2><div className="muted small">새 엑셀을 업로드하면 현재 제품 데이터 전체를 교체합니다.</div></div></div><div className="notice warn" style={{margin:"17px 0"}}><b>업로드 전 확인</b><br/>업로드는 기존 제품 목록 전체를 새 파일 기준으로 교체합니다. 기존 파일은 업데이트 이력에 보관되며, 문제가 발생하면 이전 버전으로 복구할 수 있습니다. CODE 중복은 자동 삭제하지 않고 모두 유지합니다.</div>
      <div className="uploadbox"><FileSpreadsheet size={30} color="#43805e"/><h3 style={{margin:"10px 0 5px"}}>제품 엑셀 파일 선택</h3><p className="muted small">기준 엑셀의 열 구조를 유지한 .xlsx 파일을 선택해 주세요.</p><input id="excel-file" type="file" accept=".xlsx,.xls" onChange={e=>inspectFile(e.target.files?.[0]??null)} style={{maxWidth:300,margin:"10px auto"}}/></div>
      {preview&&<div style={{marginTop:16}}><div className="notice success"><b>업로드 파일 검사 완료</b><br/>시트: {preview.sheetName}<br/>제품 데이터: {preview.products.length.toLocaleString()}행</div>{preview.warnings.length>0&&<div className="notice warn" style={{marginTop:10}}><b>검토가 필요한 안내 ({preview.warnings.length}건)</b><ul style={{marginBottom:0,paddingLeft:20}}>{preview.warnings.slice(0,8).map((w,i)=><li key={i}>{w}</li>)}</ul>{preview.warnings.length>8&&<div>그 외 {preview.warnings.length-8}건</div>}</div>}<button className="btn primary" disabled={busy} style={{marginTop:13}} onClick={()=>file&&importFile(file,preview)}><UploadCloud size={14} style={{display:"inline",verticalAlign:"middle",marginRight:6}}/>{busy?"처리 중...":"검증 완료 · 홈페이지 데이터 교체"}</button></div>}
      {message&&<div className={`notice ${messageType}`} style={{marginTop:15}}>{message}</div>}
    </div>
    <div className="admincard"><h2>업데이트 이력 및 이전 버전 복구</h2><p className="muted small">최근 업로드된 엑셀 파일 30개를 보관합니다. 복구하면 선택한 파일의 데이터가 홈페이지에 다시 적용됩니다.</p>{history.length===0?<div className="empty">아직 업데이트 이력이 없습니다.</div>:history.map(item=><div className="historyitem" key={item.id}><div><b>{item.filename}</b><div className="muted small">{new Date(item.created_at).toLocaleString("ko-KR")} · {item.total_rows.toLocaleString()}개 행</div></div><button className="btn" disabled={busy} onClick={()=>restoreVersion(item)}><RotateCcw size={13} style={{display:"inline",verticalAlign:"middle",marginRight:5}}/>이 버전 복구</button></div>)}</div>
    <div className="notice">보안 안내: 일반 방문자는 제품 조회만 가능하며, 엑셀 업로드와 이력 조회·복구는 관리자 권한이 등록된 계정만 사용할 수 있습니다.</div>
  </main>;
}
