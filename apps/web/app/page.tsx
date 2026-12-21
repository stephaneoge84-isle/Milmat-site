"use client";
import Link from "next/link";
import { FormEvent, useState } from "react";import { qualifyRequest, type QualificationResult } from "../lib/qualification/engine";
type View = "dashboard" | "accompagnement" | "documents" | "indicateurs" | "profil";
type NeedCategory = "Trésorerie et gestion" | "Développement commercial" | "Organisation" | "Ressources humaines" | "Autre";
type QualificationEntry = {
  question: string;
  answer: string;
  reason: string;
};

type CaseItem = {
  id: number;
  title: string;
  detail: string;
  category: NeedCategory;
  status: string;
  date: string;
  qualification?: QualificationEntry[];
};const nav: {id:View;label:string;mark:string}[] = [
{id:"dashboard",label:"Vue d'ensemble",mark:"⌂"},{id:"accompagnement",label:"Accompagnement",mark:"↗"},{id:"documents",label:"Mes documents",mark:"▤"},{id:"indicateurs",label:"Indicateurs",mark:"▥"},{id:"profil",label:"Mon espace",mark:"○"}];
const initial:CaseItem[]=[
{id:1,title:"Organisation de la trésorerie",detail:"Faire le point sur les entrées et sorties de trésorerie.",category:"Trésorerie et gestion",status:"En cours",date:"Mis à jour récemment"},
{id:2,title:"Développement commercial",detail:"Structurer le suivi des devis et des relances clients.",category:"Développement commercial",status:"À préparer",date:"À planifier"}];
export default function Home(){
const [view,setView]=useState<View>("dashboard"),[cases,setCases]=useState<CaseItem[]>(initial),[showForm,setShowForm]=useState(false),[title,setTitle]=useState(""),[detail,setDetail]=useState(""),[category,setCategory]=useState<NeedCategory>("Autre"),[notice,setNotice]=useState(""),[qualification,setQualification]=useState<QualificationResult|null>(null),[answers,setAnswers]=useState<Record<string,string>>({});
const [activeQualificationCaseId, setActiveQualificationCaseId] = useState<number | null>(null);
const [selectedCaseId, setSelectedCaseId] = useState<number | null>(null);
function createCase(e: FormEvent<HTMLFormElement>) {
  e.preventDefault();
  if (!title.trim()) return;

  const result = qualifyRequest({ category, title, description: detail });
  const id = Date.now();

  setQualification(result);
  setAnswers({});
  setActiveQualificationCaseId(id);
  setSelectedCaseId(null);

  setCases(v => [{
    id,
    title: title.trim(),
    detail: detail.trim() || "Besoin à préciser lors du premier échange.",
    category,
    status: "À qualifier",
    date: "Créé à l'instant"
  }, ...v]);

  setShowForm(false);
  setView("accompagnement");
  setNotice("Votre demande a été structurée. Répondez aux questions pour préparer le premier échange avec MILMAT.");
}
  function finishQualification() {
  if (!qualification || activeQualificationCaseId === null) return;

  const entries = qualification.questions.map(q => ({
    question: q.prompt,
    answer: answers[q.id]?.trim() || "Aucune réponse renseignée.",
    reason: q.reason
  }));

  setCases(current =>
    current.map(item =>
      item.id === activeQualificationCaseId
        ? {
            ...item,
            status: "Préqualifié",
            qualification: entries
          }
        : item
    )
  );

  setSelectedCaseId(activeQualificationCaseId);
  setQualification(null);
  setActiveQualificationCaseId(null);
  setNotice("Qualification terminée. Les réponses sont maintenant associées au dossier.");
}
const active=nav.find(x=>x.id===view)?.label??"Vue d'ensemble";
return <main className="workspace"><aside className="sidebar"><Link className="brand" href="/"><span className="brand-mark">M</span><span>MILMAT <small>OS</small></span></Link><div className="workspace-label">ESPACE ARTISAN</div><nav className="side-nav" aria-label="Navigation principale">{nav.map(x=><button key={x.id} className={view===x.id?"nav-item active":"nav-item"} onClick={()=>{setView(x.id);setNotice("");}}><span className="nav-mark">{x.mark}</span>{x.label}</button>)}</nav><div className="sidebar-bottom"><span className="demo-indicator"><i/>Mode démonstration</span><span className="sidebar-foot">MILMAT Formation & Conseil</span></div></aside>
<section className="main-panel"><header className="workspace-topbar"><div className="breadcrumb">MILMAT OS <span>/</span> {active}</div><div className="profile-chip"><span className="avatar">A</span><span>Compte artisan<small>Profil de démonstration</small></span></div></header>
<div className="content-area">{notice&&<div className="notice" role="status">{notice}</div>}
{view==="dashboard"&&<><div className="welcome-row"><div><p className="eyebrow">VOTRE ESPACE DE TRAVAIL</p><h1>Bonjour, et bienvenue.</h1><p className="lead">Retrouvez ici vos dossiers, vos prochaines actions et les repères utiles au pilotage de votre activité.</p></div><button className="primary-button" onClick={()=>{setView("accompagnement");setShowForm(true);}}>＋ Nouvelle demande</button></div>
<div className="welcome-banner"><div><span className="banner-kicker">UN POINT DE DÉPART</span><h2>Votre activité avance.<br/><em>Faisons le point ensemble.</em></h2><p>Décrivez une difficulté ou un objectif. MILMAT vous aide à clarifier la situation et à organiser les prochaines étapes.</p><button className="banner-link" onClick={()=>{setView("accompagnement");setShowForm(true);}}>Présenter mon besoin <span>→</span></button></div><div className="banner-orbit" aria-hidden="true"><div className="orbit-ring ring-one"/><div className="orbit-ring ring-two"/><div className="orbit-core">M</div></div></div>
<div className="section-title-row"><div><p className="eyebrow">VOTRE ACTIVITÉ</p><h2>En un coup d&apos;œil</h2></div><span className="subtle-label">APERÇU DE DÉMONSTRATION</span></div><div className="metric-grid"><article className="metric-card"><span className="metric-label">Dossiers suivis</span><strong>{cases.length.toString().padStart(2,"0")}</strong><span className="metric-foot">Demandes et accompagnements</span></article><article className="metric-card"><span className="metric-label">Actions à préparer</span><strong>02</strong><span className="metric-foot">À organiser avec votre conseiller</span></article><article className="metric-card"><span className="metric-label">Documents</span><strong>03</strong><span className="metric-foot">Exemples fictifs</span></article></div>
<div className="section-title-row dossier-heading"><div><p className="eyebrow">SUIVI PERSONNALISÉ</p><h2>Vos dossiers récents</h2></div><button className="text-button" onClick={()=>setView("accompagnement")}>Voir les dossiers →</button></div><div className="case-list">{cases.slice(0,2).map(x=><button className="case-row" key={x.id} onClick={()=>setView("accompagnement")}><span className="case-icon">↗</span><span className="case-copy"><strong>{x.title}</strong><small>{x.category} · {x.detail}</small></span><span className={x.status==="En cours"?"case-status ongoing":"case-status"}>{x.status}</span><span className="case-date">{x.date}</span><span className="case-arrow">→</span></button>)}</div></>}
{view==="accompagnement"&&<><div className="page-heading"><p className="eyebrow">ESPACE MÉTIER · 01</p><h1>Accompagnement</h1><p className="lead">Un espace pour exprimer vos besoins, suivre les sujets travaillés et garder le fil des décisions.</p></div><div className="action-panel"><div><span className="panel-kicker">UN BESOIN, UN PREMIER PAS</span><h2>Sur quel sujet souhaitez-vous être accompagné ?</h2><p>Décrivez votre situation librement. Nous préciserons ensemble les éléments utiles avant de construire un plan d&apos;action.</p></div><button className="primary-button" onClick={()=>setShowForm(v=>!v)}>{showForm?"Fermer":"＋ Créer un dossier"}</button></div>
{showForm&&<form className="request-form" onSubmit={createCase}><div className="form-heading"><div><p className="eyebrow">NOUVEAU DOSSIER</p><h2>Présentez votre besoin</h2></div><span className="form-step">01 / 01</span></div><label htmlFor="case-category">Dans quel domaine se situe votre besoin ?</label><select id="case-category" value={category} onChange={e=>setCategory(e.target.value as NeedCategory)}><option>Trésorerie et gestion</option><option>Développement commercial</option><option>Organisation</option><option>Ressources humaines</option><option>Autre</option></select><label htmlFor="case-title">En quelques mots, quel est le sujet ?</label><input id="case-title" value={title} onChange={e=>setTitle(e.target.value)} placeholder="Ex. : améliorer le suivi de ma trésorerie" required/><label htmlFor="case-detail">Quelques précisions (facultatif)</label><p className="form-guidance">{category==="Trésorerie et gestion"?"Ex. : difficultés de trésorerie, délais de paiement, visibilité sur les charges…":category==="Développement commercial"?"Ex. : trouver de nouveaux clients, suivre les devis, fidéliser…":category==="Organisation"?"Ex. : gestion du temps, répartition des tâches, méthodes de travail…":category==="Ressources humaines"?"Ex. : recrutement, intégration, management, organisation de l’équipe…":"Expliquez ce qui vous préoccupe ou ce que vous souhaitez faire évoluer."}</p><textarea id="case-detail" value={detail} onChange={e=>setDetail(e.target.value)} placeholder="Décrivez votre situation en quelques phrases…" rows={4}/><div className="demo-disclaimer">Mode démonstration : cette demande reste temporaire dans le navigateur. Elle n’est pas transmise à MILMAT et ne sera pas conservée après fermeture ou actualisation de la page.</div><div className="form-actions"><span>Un échange permettra ensuite de préciser votre situation.</span><button className="primary-button" type="submit">Enregistrer la demande →</button></div></form>}
{qualification&&<section className="qualification-panel" aria-live="polite"><div className="form-heading"><div><p className="eyebrow">QUALIFICATION DE VOTRE DEMANDE · V0.1</p><h2>Précisons votre situation</h2></div><span className="form-step">3 QUESTIONS</span></div><div className="qualification-summary"><strong>Votre demande</strong><span>{qualification.request.category} · {qualification.request.title}</span><p>{qualification.request.description||"Aucune précision complémentaire renseignée pour le moment."}</p></div><p className="qualification-intro">Ces questions permettent de préparer un échange utile. Il n’y a pas de bonne ou de mauvaise réponse : indiquez simplement ce que vous savez.</p>{qualification.questions.map((q,i)=><div className="qualification-question" key={q.id}><label htmlFor={"answer-"+q.id}>{i+1}. {q.prompt}</label><textarea id={"answer-"+q.id} rows={2} value={answers[q.id]??""} onChange={e=>setAnswers(v=>({...v,[q.id]:e.target.value}))} placeholder="Votre réponse…"/><small>{q.reason}</small></div>)}<div className="qualification-footer"><span>Les réponses restent dans cette démonstration locale.</span><button type="button" className="primary-button" onClick={finishQualification}>Terminer la qualification →</button></div><div className="guardrail-note">Préqualification indicative : aucune cause n’est affirmée et aucun diagnostic ni conseil engageant n’est produit automatiquement. La validation d’un conseiller MILMAT reste nécessaire.</div></section>}
<div className="section-title-row dossier-heading"><div><p className="eyebrow">VOTRE SUIVI</p><h2>Dossiers d&apos;accompagnement</h2></div><span className="subtle-label">{cases.length} DOSSIER(S)</span></div><div className="case-list">
  {cases.map(x => (
    <button
      type="button"
      className="case-row"
      key={x.id}
      onClick={() => setSelectedCaseId(x.id)}
    >
      <span className="case-icon">↗</span>
      <span className="case-copy">
        <strong>{x.title}</strong>
        <small>{x.detail}</small>
      </span>
      <span className={x.status === "En cours" ? "case-status ongoing" : "case-status"}>
        {x.status}
      </span>
      <span className="case-date">{x.date}</span>
      <span className="case-arrow">→</span>
    </button>
  ))}
</div>

{selectedCaseId !== null && cases.find(x => x.id === selectedCaseId) && (
  <section className="qualification-panel">
    <div className="form-heading">
      <div>
        <p className="eyebrow">DOSSIER SÉLECTIONNÉ</p>
        <h2>{cases.find(x => x.id === selectedCaseId)!.title}</h2>
      </div>
      <button
        type="button"
        className="text-button"
        onClick={() => setSelectedCaseId(null)}
      >
        Fermer
      </button>
    </div>

    {cases.find(x => x.id === selectedCaseId)!.qualification ? (
      cases.find(x => x.id === selectedCaseId)!.qualification!.map((entry, index) => (
        <div className="qualification-question" key={index}>
          <strong>{index + 1}. {entry.question}</strong>
          <p>{entry.answer}</p>
          <small>{entry.reason}</small>
        </div>
      ))
    ) : (
      <p>Ce dossier ne possède pas encore de qualification.</p>
    )}
  </section>
)} key={x.id}><span className="case-icon">↗</span><span className="case-copy"><strong>{x.title}</strong><small>{x.detail}</small></span><span className={x.status==="En cours"?"case-status ongoing":"case-status"}>{x.status}</span><span className="case-date">{x.date}</span></article>)}</div></>}
{view==="documents"&&<><div className="page-heading"><p className="eyebrow">VOTRE ESPACE DOCUMENTAIRE</p><h1>Mes documents</h1><p className="lead">Un point de rassemblement pour les pièces utiles à votre accompagnement.</p></div><div className="empty-panel"><div className="empty-symbol">▤</div><h2>Vos documents, au même endroit.</h2><p>La gestion documentaire sera activée avec le stockage sécurisé. Aucun fichier n&apos;est envoyé ni conservé dans cette démonstration.</p><span className="coming-label">FONCTIONNALITÉ À CONSTRUIRE</span></div></>}
{view==="indicateurs"&&<><div className="page-heading"><p className="eyebrow">PILOTAGE DE L&apos;ACTIVITÉ</p><h1>Mes indicateurs</h1><p className="lead">Des repères simples pour prendre du recul et décider avec méthode.</p></div><div className="metric-grid indicator-grid"><article className="metric-card"><span className="metric-label">Chiffre d&apos;affaires</span><strong>—</strong><span className="metric-foot">Aucune donnée connectée</span></article><article className="metric-card"><span className="metric-label">Trésorerie</span><strong>—</strong><span className="metric-foot">Aucune donnée connectée</span></article><article className="metric-card"><span className="metric-label">Devis en attente</span><strong>—</strong><span className="metric-foot">Aucune donnée connectée</span></article></div><div className="empty-panel compact-empty"><h2>Vos chiffres ne sont pas encore connectés.</h2><p>Les indicateurs seront construits à partir des informations que vous choisirez de partager, avec votre accord.</p></div></>}
{view==="profil"&&<><div className="page-heading"><p className="eyebrow">PARAMÈTRES PERSONNELS</p><h1>Mon espace</h1><p className="lead">Les informations et préférences liées à votre compte MILMAT.</p></div><div className="profile-panel"><span className="large-avatar">A</span><div><p className="eyebrow">PROFIL DE DÉMONSTRATION</p><h2>Compte artisan</h2><p>Aucun compte réel n&apos;est connecté. L&apos;authentification et la gestion des autorisations seront ajoutées dans une prochaine étape.</p><span className="coming-label">AUTHENTIFICATION À CONSTRUIRE</span></div></div></>}
</div><footer className="workspace-footer"><span>MILMAT Formation & Conseil</span><span>Prototype local · Données fictives · Version 0.2.0</span></footer></section></main>;
}
