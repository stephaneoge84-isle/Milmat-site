/**
 * MILMAT OS — qualification métier v0.2
 *
 * Moteur déterministe, sans appel à un fournisseur IA ni stockage.
 * Il structure les informations fournies et prépare des questions.
 * Il ne pose aucun diagnostic causal et ne recommande aucune action engageante.
 */

export const needCategories = [
  "Trésorerie et gestion",
  "Achats et marge",
  "Développement commercial",
  "Communication",
  "Organisation",
  "Ressources humaines",
  "Autre",
] as const;

export type NeedCategory = (typeof needCategories)[number];

export type QualificationInput = {
  category: NeedCategory;
  title: string;
  description?: string;
};

export type QualificationQuestion = {
  id: string;
  prompt: string;
  reason: string;
};

export type QualificationResult = {
  version: "0.2.0";
  status: "NEEDS_CLARIFICATION" | "READY_FOR_HUMAN_REVIEW";
  request: {
    category: NeedCategory;
    title: string;
    description: string;
  };
  knownInformation: string[];
  informationToClarify: string[];
  questions: QualificationQuestion[];
  guardrails: string[];
};



const categoryQuestions: Record<NeedCategory, QualificationQuestion[]> = {
  "Trésorerie et gestion": [
    {
      id: "cash_timing",
      prompt: "La difficulté concerne-t-elle surtout les encaissements, les décaissements ou le décalage entre les deux ?",
      reason: "Identifier le type de tension de trésorerie sans en présumer la cause.",
    },
    {
      id: "cash_visibility",
      prompt: "Disposez-vous d'une vision de votre trésorerie pour les quatre à huit prochaines semaines ?",
      reason: "Savoir si une visibilité prévisionnelle existe déjà.",
    },
    {
      id: "amounts",
      prompt: "Avez-vous un ordre de grandeur des montants concernés et des échéances à venir ?",
      reason: "Obtenir des repères chiffrés si l'artisan peut les communiquer.",
    },
  ],
  "Achats et marge": [
    {
      id: "purchasing_scope",
      prompt: "Quels achats pèsent le plus aujourd'hui, et auprès de combien de fournisseurs ?",
      reason: "Repérer les postes à examiner en premier.",
    },
    {
      id: "margin_visibility",
      prompt: "Connaissez-vous le coût de revient de vos principaux produits ou services ?",
      reason: "Savoir si la marge peut déjà être mesurée.",
    },
    {
      id: "purchasing_change",
      prompt: "Avez-vous constaté récemment une hausse de prix, des pertes ou des écarts de stock ?",
      reason: "Recueillir les évolutions observées sans en présumer la cause.",
    },
  ],
  "Développement commercial": [
    {
      id: "sales_stage",
      prompt: "Le principal enjeu se situe-t-il dans la recherche de prospects, la transformation des devis ou la fidélisation ?",
      reason: "Localiser l'étape commerciale concernée.",
    },
    {
      id: "sales_tracking",
      prompt: "Comment suivez-vous aujourd'hui vos prospects, devis et relances ?",
      reason: "Comprendre les pratiques et outils existants.",
    },
    {
      id: "sales_goal",
      prompt: "Quel résultat commercial cherchez-vous à atteindre et dans quel délai ?",
      reason: "Préciser l'objectif et son horizon.",
    },
  ],
  Communication: [
    {
      id: "communication_audience",
      prompt: "Qui souhaitez-vous toucher en priorité, et dans quelle zone géographique ?",
      reason: "Préciser le public avant de parler de supports.",
    },
    {
      id: "communication_channels",
      prompt: "Quels supports utilisez-vous aujourd'hui : site, réseaux sociaux, affichage, bouche-à-oreille ?",
      reason: "Partir des pratiques existantes.",
    },
    {
      id: "communication_goal",
      prompt: "Que doit faire une personne après vous avoir vu : appeler, réserver, venir, demander un devis ?",
      reason: "Définir un résultat observable.",
    },
  ],
  Organisation: [
    {
      id: "organization_scope",
      prompt: "Qu'est-ce qui est le plus difficile aujourd'hui : les priorités, le temps, les processus ou la répartition des tâches ?",
      reason: "Délimiter le sujet organisationnel.",
    },
    {
      id: "organization_frequency",
      prompt: "À quelle fréquence cette difficulté se présente-t-elle ?",
      reason: "Distinguer un incident ponctuel d'une difficulté récurrente.",
    },
    {
      id: "organization_people",
      prompt: "Qui est concerné par cette organisation : vous seul, des salariés, des associés ou des partenaires ?",
      reason: "Identifier les personnes et interactions concernées.",
    },
  ],
  "Ressources humaines": [
    {
      id: "hr_topic",
      prompt: "Votre besoin concerne-t-il le recrutement, l'intégration, la gestion d'équipe ou une situation individuelle ?",
      reason: "Identifier le sujet RH sans demander de données personnelles inutiles.",
    },
    {
      id: "hr_people",
      prompt: "Combien de personnes sont concernées et quelles fonctions sont impliquées ?",
      reason: "Comprendre le périmètre de la situation.",
    },
    {
      id: "hr_urgency",
      prompt: "Y a-t-il une échéance ou une difficulté immédiate à traiter ?",
      reason: "Repérer les contraintes de temps.",
    },
  ],
  Autre: [
    {
      id: "other_context",
      prompt: "Dans quel contexte cette difficulté apparaît-elle ?",
      reason: "Préciser le contexte avant de classer la demande.",
    },
    {
      id: "other_impact",
      prompt: "Qu'est-ce que cette situation vous empêche de faire ou de réaliser ?",
      reason: "Faire émerger les conséquences concrètes.",
    },
    {
      id: "other_goal",
      prompt: "Qu'aimeriez-vous voir changer en premier ?",
      reason: "Faire préciser le résultat attendu.",
    },
  ],
};

function clean(value: string | undefined): string {
  return (value ?? "").trim().replace(/\s+/g, " ");
}

/**
 * Produit une première trame de qualification.
 * Les questions sont des pistes à valider avec l'artisan, pas des conclusions.
 */
export function qualifyRequest(input: QualificationInput): QualificationResult {
  const title = clean(input.title);
  const description = clean(input.description);
  const knownInformation = [
    `Domaine déclaré : ${input.category}`,
    ...(title ? [`Sujet déclaré : ${title}`] : []),
    ...(description ? [`Contexte déclaré : ${description}`] : []),
  ];

  const informationToClarify = [
    "Conséquences concrètes sur l'activité",
    "Ancienneté de la situation et échéance éventuelle",
    "Résultat prioritaire attendu",
  ];

  const questionPool = categoryQuestions[input.category] ?? categoryQuestions.Autre;
  const questions = questionPool.slice(0, 3);

  return {
    version: "0.2.0",
    status: title && description
      ? "READY_FOR_HUMAN_REVIEW"
      : "NEEDS_CLARIFICATION",
    request: {
      category: input.category,
      title,
      description,
    },
    knownInformation,
    informationToClarify,
    questions,
    guardrails: [
      "Les éléments fournis sont des déclarations de l'artisan, pas des faits vérifiés.",
      "Aucune cause ne doit être présentée comme certaine sans élément probant.",
      "Les hypothèses doivent être identifiées comme telles et confirmées avec l'artisan.",
      "Aucune décision juridique, financière, sociale ou administrative engageante n'est automatisée.",
      "Un professionnel MILMAT valide le diagnostic et les recommandations avant transmission.",
    ],
  };
}
