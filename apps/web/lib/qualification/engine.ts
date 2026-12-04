/**
 * MILMAT OS — qualification métier v0.1
 *
 * Moteur déterministe, sans appel à un fournisseur IA ni stockage.
 * Il structure les informations fournies et prépare des questions.
 * Il ne pose aucun diagnostic causal et ne recommande aucune action engageante.
 */

export type NeedCategory =
  | "Trésorerie et gestion"
  | "Développement commercial"
  | "Organisation"
  | "Ressources humaines"
  | "Autre";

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
  version: "0.1.0";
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

const commonQuestions: QualificationQuestion[] = [
  {
    id: "impact",
    prompt: "Quelles conséquences cette situation a-t-elle concrètement sur votre activité ?",
    reason: "Évaluer l'impact sans supposer la gravité du problème.",
  },
  {
    id: "timeframe",
    prompt: "Depuis quand cette situation existe-t-elle et y a-t-il une échéance particulière ?",
    reason: "Comprendre la durée et les contraintes de temps.",
  },
  {
    id: "expected_outcome",
    prompt: "Quel résultat souhaiteriez-vous obtenir en priorité ?",
    reason: "Distinguer le problème exprimé de l'objectif recherché.",
  },
];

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
    version: "0.1.0",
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
