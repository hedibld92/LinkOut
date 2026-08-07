export type QuestionType = "single" | "text";

export type SurveyAudience = "patient" | "soignant";

export interface QuestionOption {
  value: string;
  label: string;
}

export interface Question {
  id: string;
  label: string;
  type: QuestionType;
  options?: QuestionOption[];
  required?: boolean;
  /** Show a free-text field when this option is selected */
  conditionalText?: {
    whenValue: string;
    fieldId: string;
    label: string;
    placeholder?: string;
    required?: boolean;
  };
}

export interface SurveyDefinition {
  audience: SurveyAudience;
  title: string;
  subtitle: string;
  duration: string;
  questions: Question[];
}

export const patientSurvey: SurveyDefinition = {
  audience: "patient",
  title: "Votre sortie des urgences",
  subtitle:
    "Quelques questions sur votre vécu après la sortie. Environ 5 à 7 minutes, aucune donnée médicale demandée.",
  duration: "5 à 7 minutes",
  questions: [
    {
      id: "q1",
      label:
        "Après votre sortie des urgences, avez-vous eu des doutes ou inquiétudes sur votre état ?",
      type: "single",
      required: true,
      options: [
        { value: "non", label: "Non, aucun doute" },
        { value: "un_peu", label: "Un peu" },
        { value: "beaucoup", label: "Oui, beaucoup" },
      ],
    },
    {
      id: "q2",
      label: "Les consignes données à votre sortie étaient-elles claires ?",
      type: "single",
      required: true,
      options: [
        { value: "tres_claires", label: "Oui, très claires" },
        { value: "plutot_claires", label: "Plutôt claires" },
        { value: "pas_claires", label: "Pas vraiment claires" },
      ],
    },
    {
      id: "q3",
      label:
        "Seriez-vous prêt(e) à recevoir un lien à remplir 3 fois après votre sortie (1h après, puis à J+1, puis à J+4) pour vérifier que tout va bien ?",
      type: "single",
      required: true,
      options: [
        { value: "oui", label: "Oui, sans problème" },
        { value: "oui_mais_beaucoup", label: "Oui, mais 3 fois me semble beaucoup" },
        { value: "non", label: "Non" },
      ],
    },
    {
      id: "q4",
      label: "Quel moyen préféreriez-vous pour ce suivi ?",
      type: "single",
      required: true,
      options: [
        { value: "sms", label: "SMS" },
        { value: "application", label: "Application" },
        { value: "email", label: "Email" },
      ],
    },
    {
      id: "q5",
      label:
        "La confidentialité de vos données de santé vous freinerait-elle à utiliser un tel outil ?",
      type: "single",
      required: true,
      options: [
        { value: "oui", label: "Oui" },
        { value: "non", label: "Non" },
      ],
    },
    {
      id: "q6",
      label: "Utilisez-vous facilement un smartphone au quotidien ?",
      type: "single",
      required: true,
      options: [
        { value: "oui", label: "Oui, sans problème" },
        { value: "un_peu", label: "Un peu" },
        { value: "non", label: "Non, difficilement" },
      ],
    },
    {
      id: "q7",
      label: "Votre tranche d'âge :",
      type: "single",
      required: true,
      options: [
        { value: "moins_18", label: "Moins de 18 ans" },
        { value: "18_40", label: "18-40 ans" },
        { value: "41_65", label: "41-65 ans" },
        { value: "plus_65", label: "Plus de 65 ans" },
      ],
    },
    {
      id: "q8",
      label: "Recommanderiez-vous ce type d'outil à un proche ?",
      type: "single",
      required: true,
      options: [
        { value: "oui", label: "Oui" },
        { value: "non", label: "Non" },
        { value: "peut_etre", label: "Peut-être" },
      ],
    },
    {
      id: "q9",
      label:
        "Utilisez-vous déjà des applications ou objets connectés liés à la santé ?",
      type: "single",
      required: true,
      options: [
        { value: "regulierement", label: "Oui, régulièrement" },
        { value: "occasionnellement", label: "Occasionnellement" },
        { value: "jamais", label: "Jamais" },
      ],
    },
    {
      id: "q10",
      label: "Acceptez-vous d'être recontacté(e) pour la suite du projet ?",
      type: "single",
      required: true,
      options: [
        {
          value: "oui",
          label: "Oui, merci de laisser un email ou un numéro de téléphone",
        },
        { value: "non", label: "Non" },
      ],
      conditionalText: {
        whenValue: "oui",
        fieldId: "q10_contact",
        label: "Email ou numéro de téléphone",
        placeholder: "ex. marie@email.fr ou 06 12 34 56 78",
        required: true,
      },
    },
    {
      id: "q11",
      label:
        "Quelles autres idées pourriez-vous apporter pour améliorer le suivi après une sortie des urgences ?",
      type: "text",
      required: false,
    },
  ],
};

export const soignantSurvey: SurveyDefinition = {
  audience: "soignant",
  title: "Le suivi vu du service",
  subtitle:
    "Votre regard terrain nous aide à calibrer un éventuel outil de suivi. Environ 5 à 7 minutes.",
  duration: "5 à 7 minutes",
  questions: [
    {
      id: "q1",
      label: "Votre fonction :",
      type: "single",
      required: true,
      options: [
        { value: "ide", label: "IDE" },
        { value: "medecin", label: "Médecin" },
        { value: "ipa", label: "IPA" },
        { value: "cadre", label: "Cadre" },
        { value: "autre", label: "Autre" },
      ],
    },
    {
      id: "q2",
      label:
        "À quelle fréquence voyez-vous des retours aux urgences qui auraient pu être évités par un meilleur suivi post-sortie ?",
      type: "single",
      required: true,
      options: [
        { value: "jamais", label: "Jamais" },
        { value: "rarement", label: "Rarement" },
        { value: "souvent", label: "Souvent" },
        { value: "tres_souvent", label: "Très souvent" },
      ],
    },
    {
      id: "q3",
      label:
        "Seriez-vous favorable à un outil qui recontacte automatiquement le patient après sa sortie pour vérifier son état et l'orienter si besoin ?",
      type: "single",
      required: true,
      options: [
        { value: "oui", label: "Oui" },
        { value: "non", label: "Non" },
        { value: "sous_conditions", label: "Sous conditions" },
      ],
      conditionalText: {
        whenValue: "sous_conditions",
        fieldId: "q3_conditions",
        label: "Lesquelles ?",
        placeholder: "Précisez les conditions…",
        required: true,
      },
    },
    {
      id: "q4",
      label: "Le recommanderiez-vous à vos patients à la sortie ?",
      type: "single",
      required: true,
      options: [
        { value: "oui", label: "Oui" },
        { value: "non", label: "Non" },
        { value: "peut_etre", label: "Peut-être" },
      ],
    },
    {
      id: "q5",
      label: "Quel serait le principal frein à son adoption dans votre service ?",
      type: "single",
      required: true,
      options: [
        { value: "manque_temps", label: "Manque de temps" },
        { value: "fiabilite", label: "Fiabilité incertaine" },
        { value: "resistance", label: "Résistance au changement" },
        { value: "autre", label: "Autre" },
      ],
    },
    {
      id: "q6",
      label: "Depuis combien de temps exercez-vous aux urgences ?",
      type: "single",
      required: true,
      options: [
        { value: "moins_2", label: "Moins de 2 ans" },
        { value: "2_10", label: "2 à 10 ans" },
        { value: "plus_10", label: "Plus de 10 ans" },
      ],
    },
    {
      id: "q7",
      label:
        "Existe-t-il déjà un dispositif de suivi post-sortie dans votre service actuellement ?",
      type: "single",
      required: true,
      options: [
        { value: "oui", label: "Oui" },
        { value: "non", label: "Non" },
        { value: "ne_sais_pas", label: "Je ne sais pas" },
      ],
    },
    {
      id: "q8",
      label: "Accepteriez-vous que votre service teste cet outil en pilote réel ?",
      type: "single",
      required: true,
      options: [
        { value: "oui", label: "Oui" },
        { value: "non", label: "Non" },
        { value: "a_voir", label: "À voir" },
      ],
    },
    {
      id: "q9",
      label:
        "Combien de patients votre service prend-il en charge en moyenne par jour ?",
      type: "single",
      required: true,
      options: [
        { value: "moins_50", label: "Moins de 50" },
        { value: "50_100", label: "50-100" },
        { value: "100_200", label: "100-200" },
        { value: "plus_200", label: "Plus de 200" },
      ],
    },
    {
      id: "q10",
      label: "Acceptez-vous d'être recontacté(e) pour la suite du projet ?",
      type: "single",
      required: true,
      options: [
        {
          value: "oui",
          label: "Oui, merci de laisser un email ou un numéro de téléphone",
        },
        { value: "non", label: "Non" },
      ],
      conditionalText: {
        whenValue: "oui",
        fieldId: "q10_contact",
        label: "Email ou numéro de téléphone",
        placeholder: "ex. jean.dupont@chu.fr ou 06 12 34 56 78",
        required: true,
      },
    },
    {
      id: "q11",
      label:
        "Quelles autres idées pourriez-vous apporter pour améliorer le suivi post-urgences ?",
      type: "text",
      required: false,
    },
  ],
};

export function getSurvey(audience: SurveyAudience): SurveyDefinition {
  return audience === "patient" ? patientSurvey : soignantSurvey;
}

// Clés d'answers réellement définies par ce sondage (questions + champs
// conditionnels) : sert d'allowlist côté API pour ne jamais stocker des clés
// arbitraires envoyées dans une requête.
export function getAnswerKeys(survey: SurveyDefinition): Set<string> {
  const keys = new Set<string>();
  for (const question of survey.questions) {
    keys.add(question.id);
    if (question.conditionalText) keys.add(question.conditionalText.fieldId);
  }
  return keys;
}

export function getOptionLabel(
  survey: SurveyDefinition,
  questionId: string,
  value: string
): string {
  const question = survey.questions.find((q) => q.id === questionId);
  if (!question?.options) return value;
  return question.options.find((o) => o.value === value)?.label ?? value;
}
