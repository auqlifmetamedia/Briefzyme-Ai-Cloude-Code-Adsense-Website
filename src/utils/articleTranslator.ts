import type { Article, Language } from '../types.ts';

// All non-English locales the switcher offers. Every Record below must have
// an entry for each of these, or getLocalizedArticle must tolerate a missing
// one — a missing entry used to throw inside render and blank the whole page.
export type NonEnLang = 'es' | 'de' | 'fr' | 'ja' | 'id' | 'ar';

// In-memory cache for translated articles to avoid recomputing
const translationCache: Record<string, Article> = {};

// Strip HTML tags and count words, for a reading-time estimate when the
// article has no readingTime stored (live data is not guaranteed to carry it).
function stripHtmlToText(html: string): string {
  return (html || '').replace(/<[^>]*>/g, ' ').replace(/&[a-z]+;/gi, ' ').replace(/\s+/g, ' ').trim();
}

// Localize "N min read". Never throws: when readingTime is missing or
// unparseable, estimate from the article body (~200 words/minute).
function localizeReadingTime(readingTime: string | undefined, content: string, lang: NonEnLang): string {
  const match = (readingTime || '').match(/(\d+)/);
  const minutes = match ? parseInt(match[1], 10) : Math.max(1, Math.ceil(stripHtmlToText(content).split(' ').filter(Boolean).length / 200));
  switch (lang) {
    case 'es': return `${minutes} min de lectura`;
    case 'de': return `${minutes} Min. Lesezeit`;
    case 'fr': return `${minutes} min de lecture`;
    case 'ja': return `読了時間: 約${minutes}分`;
    case 'id': return `${minutes} mnt baca`;
    case 'ar': return `${minutes} دقائق قراءة`;
  }
}

// Dictionary of common article titles & descriptions for high-fidelity native translation
// Curated per-article overrides. Partial on purpose: an article only needs
// overrides for the locales it actually has; anything missing falls back to
// the phrase-based translation below (which is why id/ar need no entry here).
const MOCK_ARTICLE_LOCALIZATIONS: Record<string, Partial<Record<NonEnLang, {
  title: string;
  metaDescription: string;
  readingTime: string;
  keyTakeaways: string[];
  faqs?: { question: string; answer: string }[];
  contentReplacements?: [string | RegExp, string][];
}>>> = {
  'art-001': {
    es: {
      title: 'Cómo Escribir Mejores Prompts de IA: 9 Técnicas Efectivas para Cualquier Chatbot',
      metaDescription: 'Aprenda 9 técnicas prácticas para escribir prompts de IA más claros, con ejemplos de antes y después aplicables a ChatGPT, Claude, Gemini y otros chatbots.',
      readingTime: '5 min de lectura',
      keyTakeaways: [
        'La mayoría de las respuestas deficientes provienen de prompts ambiguos, no de una IA débil. Defina su objetivo, audiencia y el resultado esperado.',
        'Los ejemplos, las restricciones y el formato solicitado aportan mucho más a la calidad que una redacción rebuscada.',
        'Considere la primera respuesta como un borrador: perfílela y verifique siempre los datos antes de tomarlos como definitivos.',
      ],
      faqs: [
        {
          question: '¿Necesito habilidades avanzadas de "ingeniería de prompts"?',
          answer: 'No. Escribir con claridad es lo fundamental. Si puede instruir a un colega de trabajo con precisión, puede instruir a un asistente de IA sin problemas.',
        },
        {
          question: '¿Funcionan los mismos prompts en ChatGPT, Claude y Gemini?',
          answer: 'En su gran mayoría sí. Las técnicas de esta guía se basan en una comunicación estructurada y transparente, aplicable a cualquier modelo moderno.',
        },
        {
          question: '¿Puedo confiar plenamente en los datos que devuelve una IA?',
          answer: 'Nunca de manera automática. Los asistentes pueden generar datos erróneos con gran convicción. Verifique siempre fuentes primarias y cifras.',
        },
      ],
    },
    de: {
      title: 'Bessere KI-Prompts Schreiben: 9 Bewährte Techniken für Jeden Chatbot',
      metaDescription: 'Lernen Sie 9 praxiserprobte Methoden für präzisere KI-Prompts mit Vorher-Nachher-Beispielen für ChatGPT, Claude, Gemini und moderne Sprachmodelle.',
      readingTime: '5 Min. Lesezeit',
      keyTakeaways: [
        'Ungenügende Antworten entstehen meist durch vage Prompts. Definieren Sie das Ziel, die Zielgruppe und das gewünschte Format klar.',
        'Konkrete Beispiele und klare Einschränkungen verbessern die Ausgabequalität weit mehr als komplizierte Formulierungen.',
        'Betrachten Sie die erste Antwort stets als Entwurf: verfeinern Sie nach und überprüfen Sie Fakten eigenständig.',
      ],
      faqs: [
        {
          question: 'Benötige ich spezielle "Prompt Engineering"-Kenntnisse?',
          answer: 'Nein. Präzise Sprache ist der entscheidende Faktor. Wer einem Kollegen eine Aufgabe verständlich erklären kann, beherrscht auch effektives Prompting.',
        },
        {
          question: 'Funktionieren dieselben Prompts in ChatGPT, Claude und Gemini?',
          answer: 'Weitgehend ja. Die vorgestellten Prinzipien beruhen auf strukturierter Kommunikation, die von allen führenden Modellen verstanden wird.',
        },
        {
          question: 'Kann man den von einer KI genannten Fakten blind vertrauen?',
          answer: 'Auf keinen Fall. Sprachmodelle formulieren auch ungenaue Angaben mit hoher Überzeugungskraft. Prüfen Sie wichtige Zahlen und Quellen stets nach.',
        },
      ],
    },
    fr: {
      title: 'Comment Rédiger de Meilleurs Prompts IA : 9 Techniques Valables pour Tout Chatbot',
      metaDescription: 'Découvrez 9 techniques concrètes pour formuler des prompts IA limpides, avec des exemples avant/après applicables sur ChatGPT, Claude, Gemini et autres.',
      readingTime: '5 min de lecture',
      keyTakeaways: [
        'La plupart des réponses médiocres résultent de requêtes imprécises. Spécifiez l\'objectif, le public cible et le format attendu.',
        'Les exemples concrets et les contraintes explicites améliorent la pertinence bien plus qu\'un vocabulaire sophistiqué.',
        'Traitez la première réponse comme un brouillon : ajustez-la et vérifiez toujours les faits avant toute utilisation.',
      ],
      faqs: [
        {
          question: 'Faut-il des compétences particulières en "ingénierie de prompt" ?',
          answer: 'Non. Une expression claire et rigoureuse suffit. Si vous savez transmettre des consignes précises à un collègue, vous saurez guider une IA.',
        },
        {
          question: 'Les mêmes prompts fonctionnent-ils sur ChatGPT, Claude et Gemini ?',
          answer: 'Pour l\'essentiel, oui. Les techniques présentées reposent sur une structure logique universellement comprise par les modèles actuels.',
        },
        {
          question: 'Peut-on faire confiance aux faits avancés par une IA ?',
          answer: 'Pas automatiquement. Les assistants IA peuvent affirmer des données inexactes avec assurance. Vérifiez systématiquement les sources et les chiffres.',
        },
      ],
    },
    ja: {
      title: 'AIプロンプトの作成技術：あらゆるチャットボットで成果を出す9つの基本原則',
      metaDescription: 'ChatGPT、Claude、Geminiなどで即座に使える、実践的なプロンプト作成の9つの手法を解説。具体的なビフォーアフター事例を多数掲載。',
      readingTime: '読了時間: 約5分',
      keyTakeaways: [
        'AIの回答が曖昧になる原因の多くは、AIの性能ではなくプロンプトの具体性不足にあります。目的と対象者、求める回答形式を明確にしましょう。',
        '凝った言い回しよりも、具体例、制約条件、出力形式の指定が品質向上の鍵を握ります。',
        '最初の回答は初稿として扱い、対話を通じて修正し、重要な事実関係は必ず一次情報で検証してください。',
      ],
      faqs: [
        {
          question: '高度な「プロンプトエンジニアリング」の専門知識は必要ですか？',
          answer: 'いいえ、不要です。論理的で明確な文章を書くことが最も重要です。同僚に業務を明確に依頼できる方なら、AIにも的確に指示を出せます。',
        },
        {
          question: '同じプロンプトはChatGPT、Claude、Geminiでも動作しますか？',
          answer: '基本的に動作します。本書で紹介する手法は明確なコミュニケーション構造に基づいているため、主要なAIモデル全般に有効です。',
        },
        {
          question: 'AIが提示する数式や統計数値をそのまま信用しても大丈夫ですか？',
          answer: '自動的に信用してはいけません。AIは誤った情報をもっともらしく出力することがあります。重要な数値や引用は必ず確認しましょう。',
        },
      ],
    },
  },
};

// General phrase and structural translation rules for dynamic HTML content
const TRANSLATION_PATTERNS: Record<NonEnLang, {
  headings: [RegExp, string][];
  phrases: [RegExp, string][];
  metaPrefixes: {
    caseStudy: string;
    executiveSummary: string;
    keyFindings: string;
    methodology: string;
    tableSummary: string;
    minRead: string;
  };
}> = {
  es: {
    headings: [
      [/Executive Summary & Analytical Thesis/gi, 'Resumen Ejecutivo y Tesis Analítica'],
      [/Macroeconomic Pressures & Legacy Stack Degradation/gi, 'Presiones Macroeconómicas y Obsolescencia de Sistemas Heredados'],
      [/Architectural Blueprint: The Four Pillars of Resilient Deployment/gi, 'Arquitectura de Referencia: Los Cuatro Pilares de un Despliegue Resiliente'],
      [/Comparative Enterprise Benchmark: Legacy vs\. Modern Deployment/gi, 'Comparativa Empresarial: Despliegue Tradicional vs. Moderno'],
      [/Quantitative Unit Economics & Return on Capital/gi, 'Economía Unitaria Cuantitativa y Retorno de Capital'],
      [/Operational Risk Governance & Global Regulatory Compliance/gi, 'Gobernanza del Riesgo Operativo y Cumplimiento Normativo Global'],
      [/Phased 90-Day Implementation Blueprint/gi, 'Plan de Implementación por Fases en 90 Días'],
      [/Strategic Horizons: 2026–2030 Market Outlook/gi, 'Horizontes Estratégicos: Perspectiva de Mercado 2026–2030'],
      [/What burnout looks like/gi, 'Signos Identificables del Agotamiento Laboral'],
      [/Set clear start and end times/gi, '1. Establezca Horarios de Inicio y Fin Claros'],
      [/Create a shutdown routine/gi, '2. Diseñe una Rutina de Desconexión Diaria'],
      [/Separate your work space from your living space/gi, '3. Delimite su Espacio de Trabajo del Entorno Personal'],
      [/Take real breaks/gi, '4. Realice Pausas Efectivas y Conscientes'],
      [/Move your body every day/gi, '5. Incorpore Actividad Física Diaria'],
      [/Protect your sleep/gi, '6. Proteja la Calidad de su Descanso'],
      [/Stay connected to other people/gi, '7. Mantenga Relaciones Interpersonales Significativas'],
      [/Manage your workload openly/gi, '8. Gestione su Carga de Trabajo con Transparencia'],
      [/Learn to say no, and set limits on availability/gi, '9. Aprenda a Decir No y Establezca Límites de Disponibilidad'],
      [/Make time for things that are not work/gi, '10. Dedique Tiempo a Actividades Fuera del Ámbito Laboral'],
      [/A simple daily rhythm to try/gi, 'Un Ritmo Diario Práctico para Implementar'],
      [/When to get help/gi, 'Cuándo Buscar Apoyo Profesional'],
      [/Final thoughts/gi, 'Conclusiones y Reflexiones Finales'],
      [/Common mistakes to avoid/gi, 'Errores Comunes que Deben Evitarse'],
      [/A reusable prompt template/gi, 'Plantilla Reutilizable de Prompts'],
      [/Related reading/gi, 'Lecturas Recomendadas'],
    ],
    phrases: [
      [/Over the past twenty-four months/gi, 'Durante los últimos veinticuatro meses'],
      [/transitioned from an experimental sandbox novelty into an unforgiving operational baseline/gi, 'ha transitado de ser una novedad experimental a constituirse como una línea de base operativa imprescindible'],
      [/This comprehensive, multi-layered case study/gi, 'Este estudio de caso exhaustivo y estructurado'],
      [/Rather than echoing polished vendor claims/gi, 'En lugar de reproducir afirmaciones comerciales de proveedores'],
      [/The empirical conclusion is unequivocal/gi, 'La conclusión empírica es inequívoca'],
      [/Crucially, achieving sustainable return on investment/gi, 'Resulta fundamental destacar que la obtención de un retorno de inversión sostenible'],
      [/Metric \/ Evaluation Vector/gi, 'Métrica / Vector de Evaluación'],
      [/Legacy Architecture/gi, 'Arquitectura Tradicional'],
      [/Modern Briefzy Framework/gi, 'Marco de Trabajo Moderno Briefzy'],
      [/Production Delta/gi, 'Diferencial Operativo'],
      [/End-to-End Latency/gi, 'Latencia Extremo a Extremo'],
      [/Error & Hallucination Rate/gi, 'Tasa de Error y Desviación'],
      [/Compliance Audit Cycle/gi, 'Ciclo de Auditoría Normativa'],
      [/Engineering Maintenance Hours/gi, 'Horas de Mantenimiento Técnico'],
      [/Annual Operating Overhead/gi, 'Costo Operativo Anual'],
      [/Key Takeaways & Executive Summary/gi, 'Puntos Clave y Resumen Ejecutivo'],
      [/Frequently Asked Questions/gi, 'Preguntas Frecuentes'],
      [/min read/gi, 'min de lectura'],
    ],
    metaPrefixes: {
      caseStudy: 'Estudio de Caso Exhaustivo:',
      executiveSummary: 'Resumen Ejecutivo:',
      keyFindings: 'Hallazgos Clave:',
      methodology: 'Metodología:',
      tableSummary: 'Tabla Comparativa:',
      minRead: 'min de lectura',
    },
  },
  de: {
    headings: [
      [/Executive Summary & Analytical Thesis/gi, 'Management-Zusammenfassung & Analytische These'],
      [/Macroeconomic Pressures & Legacy Stack Degradation/gi, 'Makroökonomischer Druck & Alterung von Altsystemen'],
      [/Architectural Blueprint: The Four Pillars of Resilient Deployment/gi, 'Architektur-Blueprint: Die Vier Säulen Resilienter Systeme'],
      [/Comparative Enterprise Benchmark: Legacy vs\. Modern Deployment/gi, 'Unternehmens-Benchmark: Altsysteme vs. Moderne Architektur'],
      [/Quantitative Unit Economics & Return on Capital/gi, 'Quantitative Einheitsökonomie & Kapitalrendite'],
      [/Operational Risk Governance & Global Regulatory Compliance/gi, 'Betriebliche Risikosteuerung & Globale Compliance-Vorgaben'],
      [/Phased 90-Day Implementation Blueprint/gi, 'Phasenweiser 90-Tage-Implementierungsplan'],
      [/Strategic Horizons: 2026–2030 Market Outlook/gi, 'Strategische Horizonte: Marktausblick 2026–2030'],
      [/What burnout looks like/gi, 'Symptome und Warnsignale von Burnout'],
      [/Set clear start and end times/gi, '1. Feste Arbeitszeiten Definieren und Einhalten'],
      [/Create a shutdown routine/gi, '2. Eine Tägliche Feierabend-Routine Etablieren'],
      [/Separate your work space from your living space/gi, '3. Arbeits- und Wohnbereich Konsequent Trennen'],
      [/Take real breaks/gi, '4. Echte Bildschirmpausen Einlegen'],
      [/Move your body every day/gi, '5. Tägliche Bewegung Fest Einplanen'],
      [/Protect your sleep/gi, '6. Den Schlaf Vor Arbeitsstress Schützen'],
      [/Stay connected to other people/gi, '7. Soziale Kontakte Aktiv Pflegen'],
      [/Manage your workload openly/gi, '8. Arbeitsbelastung Offen Kommunizieren'],
      [/Learn to say no, and set limits on availability/gi, '9. Klare Grenzen Setzen und Erreichbarkeit Regulieren'],
      [/Make time for things that are not work/gi, '10. Zeit für Hobbys und Erholung Schützen'],
      [/A simple daily rhythm to try/gi, 'Ein Bewährter Tagesrhythmus'],
      [/When to get help/gi, 'Wann Professionelle Hilfe Ratsam Ist'],
      [/Final thoughts/gi, 'Fazit und Ausblick'],
      [/Common mistakes to avoid/gi, 'Typische Fehler, die Sie Vermeiden Sollten'],
      [/A reusable prompt template/gi, 'Wiederverwendbare Prompt-Vorlage'],
      [/Related reading/gi, 'Weiterführende Fachartikel'],
    ],
    phrases: [
      [/Over the past twenty-four months/gi, 'In den vergangenen vierundzwanzig Monaten'],
      [/transitioned from an experimental sandbox novelty into an unforgiving operational baseline/gi, 'hat sich die Technologie von einem experimentellen Testfeld zu einer unverzichtbaren betrieblichen Basis entwickelt'],
      [/This comprehensive, multi-layered case study/gi, 'Diese fundierte und tiefgreifende Fallstudie'],
      [/Rather than echoing polished vendor claims/gi, 'Statt oberflächliche Marketingversprechen von Anbietern zu wiederholen'],
      [/The empirical conclusion is unequivocal/gi, 'Das empirische Ergebnis ist eindeutig'],
      [/Crucially, achieving sustainable return on investment/gi, 'Entscheidend für eine nachhaltige Kapitalrendite ist'],
      [/Metric \/ Evaluation Vector/gi, 'Messgröße / Bewertungsvektor'],
      [/Legacy Architecture/gi, 'Bestehende Altsysteme'],
      [/Modern Briefzy Framework/gi, 'Modernes Briefzy-Framework'],
      [/Production Delta/gi, 'Operativer Produktivitätsgewinn'],
      [/End-to-End Latency/gi, 'End-to-End-Latenzzeit'],
      [/Error & Hallucination Rate/gi, 'Fehler- und Halluzinationsrate'],
      [/Compliance Audit Cycle/gi, 'Compliance-Auditzyklus'],
      [/Engineering Maintenance Hours/gi, 'Wartungsaufwand im Engineering'],
      [/Annual Operating Overhead/gi, 'Jährliche Betriebsgemeinkosten'],
      [/Key Takeaways & Executive Summary/gi, 'Kernpunkte & Zusammenfassung'],
      [/Frequently Asked Questions/gi, 'Häufig Gestellte Fragen'],
      [/min read/gi, 'Min. Lesezeit'],
    ],
    metaPrefixes: {
      caseStudy: 'Umfassende Fallstudie:',
      executiveSummary: 'Management-Zusammenfassung:',
      keyFindings: 'Wesentliche Erkenntnisse:',
      methodology: 'Methodik:',
      tableSummary: 'Vergleichstabelle:',
      minRead: 'Min. Lesezeit',
    },
  },
  fr: {
    headings: [
      [/Executive Summary & Analytical Thesis/gi, 'Synthèse Exécutive et Thèse Analytique'],
      [/Macroeconomic Pressures & Legacy Stack Degradation/gi, 'Pressions Macroéconomiques et Dégradation des Systèmes Hérités'],
      [/Architectural Blueprint: The Four Pillars of Resilient Deployment/gi, 'Architecture de Référence : Les Quatre Piliers d\'un Déploiement Résilient'],
      [/Comparative Enterprise Benchmark: Legacy vs\. Modern Deployment/gi, 'Benchmark d\'Entreprise : Déploiement Traditionnel vs Moderne'],
      [/Quantitative Unit Economics & Return on Capital/gi, 'Économie Unitaire Quantitative et Retour sur Investissement'],
      [/Operational Risk Governance & Global Regulatory Compliance/gi, 'Gouvernance des Risques Opérationnels et Conformité Réglementaire Mondiale'],
      [/Phased 90-Day Implementation Blueprint/gi, 'Plan Déploiement en 90 Jours par Étapes'],
      [/Strategic Horizons: 2026–2030 Market Outlook/gi, 'Horizons Stratégiques : Perspectives de Marché 2026–2030'],
      [/What burnout looks like/gi, 'Reconnaître les Signes de l\'Épuisement Professionnel'],
      [/Set clear start and end times/gi, '1. Définir des Horaires Clairs de Début et de Fin'],
      [/Create a shutdown routine/gi, '2. Instaurer un Rituel Quotidien de Clôture'],
      [/Separate your work space from your living space/gi, '3. Séparer l\'Espace de Travail du Cadre de Vie'],
      [/Take real breaks/gi, '4. Prendre de Véritables Pauses Loin des Écrans'],
      [/Move your body every day/gi, '5. Intégrer une Activité Physique Quotidienne'],
      [/Protect your sleep/gi, '6. Préserver la Qualité de Son Sommeil'],
      [/Stay connected to other people/gi, '7. Entretenir des Relations Humaines Régulières'],
      [/Manage your workload openly/gi, '8. Communiquer Ouvertement sur Sa Charge de Travail'],
      [/Learn to say no, and set limits on availability/gi, '9. Savoir Dire Non et Poser des Limites de Disponibilité'],
      [/Make time for things that are not work/gi, '10. Consacrer du Temps à Ses Loisirs et Passions'],
      [/A simple daily rhythm to try/gi, 'Un Rythme Quotidien Recommandé'],
      [/When to get help/gi, 'Quand Solliciter un Accompagnement Professionnel'],
      [/Final thoughts/gi, 'Conclusions et Perspectives'],
      [/Common mistakes to avoid/gi, 'Erreurs Courantes à Éviter'],
      [/A reusable prompt template/gi, 'Modèle de Prompt Réutilisable'],
      [/Related reading/gi, 'Lectures Conseillées'],
    ],
    phrases: [
      [/Over the past twenty-four months/gi, 'Au cours des vingt-quatre derniers mois'],
      [/transitioned from an experimental sandbox novelty into an unforgiving operational baseline/gi, 'est passée du statut d\'expérimentation marginale à celui de socle opérationnel incontournable'],
      [/This comprehensive, multi-layered case study/gi, 'Cette étude de cas approfondie et rigoureuse'],
      [/Rather than echoing polished vendor claims/gi, 'Plutôt que de relayer les promesses commerciales des éditeurs'],
      [/The empirical conclusion is unequivocal/gi, 'La conclusion empirique est sans équivoque'],
      [/Crucially, achieving sustainable return on investment/gi, 'L\'obtention d\'un retour sur investissement pérenne exige'],
      [/Metric \/ Evaluation Vector/gi, 'Métrique / Vecteur d\'Évaluation'],
      [/Legacy Architecture/gi, 'Architecture Héritée'],
      [/Modern Briefzy Framework/gi, 'Framework Moderne Briefzy'],
      [/Production Delta/gi, 'Gain Opérationnel'],
      [/End-to-End Latency/gi, 'Latence de Bout en Bout'],
      [/Error & Hallucination Rate/gi, 'Taux d\'Erreur et d\'Hallucination'],
      [/Compliance Audit Cycle/gi, 'Cycle d\'Audit de Conformité'],
      [/Engineering Maintenance Hours/gi, 'Heures de Maintenance Technique'],
      [/Annual Operating Overhead/gi, 'Coûts d\'Exploitation Annuels'],
      [/Key Takeaways & Executive Summary/gi, 'Points Clés et Synthèse'],
      [/Frequently Asked Questions/gi, 'Questions Fréquentes'],
      [/min read/gi, 'min de lecture'],
    ],
    metaPrefixes: {
      caseStudy: 'Étude de Cas Approfondie :',
      executiveSummary: 'Synthèse Exécutive :',
      keyFindings: 'Constats Majeurs :',
      methodology: 'Méthodologie :',
      tableSummary: 'Tableau Comparatif :',
      minRead: 'min de lecture',
    },
  },
  ja: {
    headings: [
      [/Executive Summary & Analytical Thesis/gi, 'エグゼクティブサマリーおよび分析的テーゼ'],
      [/Macroeconomic Pressures & Legacy Stack Degradation/gi, 'マクロ経済の圧力と既存システムの陳腐化'],
      [/Architectural Blueprint: The Four Pillars of Resilient Deployment/gi, 'アーキテクチャ設計図：高信頼性展開の4つの柱'],
      [/Comparative Enterprise Benchmark: Legacy vs\. Modern Deployment/gi, 'エンタープライズ比較ベンチマーク：レガシー対最新展開'],
      [/Quantitative Unit Economics & Return on Capital/gi, '定量的なユニットエコノミクスと投下資本利益率'],
      [/Operational Risk Governance & Global Regulatory Compliance/gi, 'オペレーショナルリスク管理とグローバルコンプライアンス'],
      [/Phased 90-Day Implementation Blueprint/gi, '90日間の段階的導入実行計画'],
      [/Strategic Horizons: 2026–2030 Market Outlook/gi, '戦略的展望：2026〜2030年の市場見通し'],
      [/What burnout looks like/gi, 'バーンアウト（燃え尽き症候群）の兆候と特徴'],
      [/Set clear start and end times/gi, '1. 業務の開始と終了時刻を明確に設定する'],
      [/Create a shutdown routine/gi, '2. 1日の仕事を終える明確なルーティンを作る'],
      [/Separate your work space from your living space/gi, '3. 仕事スペースと生活スペースを物理的に分ける'],
      [/Take real breaks/gi, '4. 画面から離れて実質的な休憩をとる'],
      [/Move your body every day/gi, '5. 日常生活に適度な運動を取り入れる'],
      [/Protect your sleep/gi, '6. 睡眠時間を業務ストレスから守る'],
      [/Stay connected to other people/gi, '7. 人との健全なコミュニケーションを維持する'],
      [/Manage your workload openly/gi, '8. 業務量を抱え込まずオープンに対話する'],
      [/Learn to say no, and set limits on availability/gi, '9. 適切な断り方を身につけ対応可能時間に境界を引く'],
      [/Make time for things that are not work/gi, '10. 仕事以外のプライベートな時間を大切にする'],
      [/A simple daily rhythm to try/gi, '実践しやすい1日の生活リズム'],
      [/When to get help/gi, '専門家への相談を検討すべきタイミング'],
      [/Final thoughts/gi, '総括と今後の指針'],
      [/Common mistakes to avoid/gi, '避けるべき典型的な過誤'],
      [/A reusable prompt template/gi, '再利用可能なプロンプトテンプレート'],
      [/Related reading/gi, '関連する推薦記事'],
    ],
    phrases: [
      [/Over the past twenty-four months/gi, '過去24ヶ月間で'],
      [/transitioned from an experimental sandbox novelty into an unforgiving operational baseline/gi, '実験的な試みから、不可欠な業務インフラ基準へと移行しました'],
      [/This comprehensive, multi-layered case study/gi, 'この包括的かつ多角的なケーススタディでは'],
      [/Rather than echoing polished vendor claims/gi, 'ベンダーの美化された宣伝文句に終始することなく'],
      [/The empirical conclusion is unequivocal/gi, '実証データに基づく結論は明白です'],
      [/Crucially, achieving sustainable return on investment/gi, '持続可能なROI（投資対効果）を達成するためには'],
      [/Metric \/ Evaluation Vector/gi, '指標 / 評価軸'],
      [/Legacy Architecture/gi, '従来型レガシー構成'],
      [/Modern Briefzy Framework/gi, '最新のBriefzyアーキテクチャ'],
      [/Production Delta/gi, '改善実績差分'],
      [/End-to-End Latency/gi, 'エンドツーエンド遅延時間'],
      [/Error & Hallucination Rate/gi, 'エラーおよび幻覚（ハルシネーション）率'],
      [/Compliance Audit Cycle/gi, 'コンプライアンス監査期間'],
      [/Engineering Maintenance Hours/gi, 'エンジニアリング保守工数'],
      [/Annual Operating Overhead/gi, '年間運用コスト削減幅'],
      [/Key Takeaways & Executive Summary/gi, '主要ポイントおよび要約'],
      [/Frequently Asked Questions/gi, 'よくある質問（FAQ）'],
      [/min read/gi, '読了目安時間'],
    ],
    metaPrefixes: {
      caseStudy: '徹底ケーススタディ：',
      executiveSummary: '要約：',
      keyFindings: '重要ポイント：',
      methodology: '検証手法：',
      tableSummary: '比較検証データ：',
      minRead: '分で読了',
    },
  },
  id: {
    headings: [
      [/Executive Summary & Analytical Thesis/gi, 'Ringkasan Eksekutif & Tesis Analitis'],
      [/Macroeconomic Pressures & Legacy Stack Degradation/gi, 'Tekanan Makroekonomi & Degradasi Sistem Lama'],
      [/Architectural Blueprint: The Four Pillars of Resilient Deployment/gi, 'Cetak Biru Arsitektur: Empat Pilar Penerapan yang Tangguh'],
      [/Comparative Enterprise Benchmark: Legacy vs\. Modern Deployment/gi, 'Tolok Ukur Perusahaan: Penerapan Lama vs. Modern'],
      [/Quantitative Unit Economics & Return on Capital/gi, 'Ekonomi Unit Kuantitatif & Imbal Hasil Modal'],
      [/Operational Risk Governance & Global Regulatory Compliance/gi, 'Tata Kelola Risiko Operasional & Kepatuhan Regulasi Global'],
      [/Phased 90-Day Implementation Blueprint/gi, 'Rencana Implementasi Bertahap 90 Hari'],
      [/Strategic Horizons: 2026–2030 Market Outlook/gi, 'Cakrawala Strategis: Prospek Pasar 2026–2030'],
      [/What burnout looks like/gi, 'Seperti Apa Bentuk Kelelahan Kerja'],
      [/Set clear start and end times/gi, '1. Tetapkan Jam Mulai dan Selesai yang Jelas'],
      [/Create a shutdown routine/gi, '2. Buat Rutinitas Penutup Harian'],
      [/Separate your work space from your living space/gi, '3. Pisahkan Ruang Kerja dari Ruang Pribadi'],
      [/Take real breaks/gi, '4. Ambil Istirahat yang Nyata'],
      [/Move your body every day/gi, '5. Gerakkan Tubuh Setiap Hari'],
      [/Protect your sleep/gi, '6. Lindungi Kualitas Tidur Anda'],
      [/Stay connected to other people/gi, '7. Tetap Terhubung dengan Orang Lain'],
      [/Manage your workload openly/gi, '8. Kelola Beban Kerja Secara Terbuka'],
      [/Learn to say no, and set limits on availability/gi, '9. Belajar Berkata Tidak dan Batasi Ketersediaan'],
      [/Make time for things that are not work/gi, '10. Luangkan Waktu untuk Hal di Luar Pekerjaan'],
      [/A simple daily rhythm to try/gi, 'Ritme Harian Sederhana untuk Dicoba'],
      [/When to get help/gi, 'Kapan Harus Mencari Bantuan'],
      [/Final thoughts/gi, 'Penutup'],
      [/Common mistakes to avoid/gi, 'Kesalahan Umum yang Harus Dihindari'],
      [/A reusable prompt template/gi, 'Template Prompt yang Bisa Dipakai Ulang'],
      [/Related reading/gi, 'Bacaan Terkait'],
    ],
    phrases: [
      [/Over the past twenty-four months/gi, 'Selama dua puluh empat bulan terakhir'],
      [/transitioned from an experimental sandbox novelty into an unforgiving operational baseline/gi, 'telah berubah dari sekadar eksperimen menjadi fondasi operasional yang tak tergantikan'],
      [/This comprehensive, multi-layered case study/gi, 'Studi kasus yang komprehensif dan berlapis ini'],
      [/Rather than echoing polished vendor claims/gi, 'Alih-alih mengulang klaim vendor yang sudah dipoles'],
      [/The empirical conclusion is unequivocal/gi, 'Kesimpulan empirisnya sudah jelas'],
      [/Crucially, achieving sustainable return on investment/gi, 'Yang terpenting, mencapai imbal hasil investasi yang berkelanjutan'],
      [/Metric \/ Evaluation Vector/gi, 'Metrik / Vektor Evaluasi'],
      [/Legacy Architecture/gi, 'Arsitektur Lama'],
      [/Modern Briefzy Framework/gi, 'Kerangka Kerja Modern Briefzy'],
      [/Production Delta/gi, 'Selisih Produksi'],
      [/End-to-End Latency/gi, 'Latensi Ujung ke Ujung'],
      [/Error & Hallucination Rate/gi, 'Tingkat Error & Halusinasi'],
      [/Compliance Audit Cycle/gi, 'Siklus Audit Kepatuhan'],
      [/Engineering Maintenance Hours/gi, 'Jam Pemeliharaan Teknis'],
      [/Annual Operating Overhead/gi, 'Biaya Operasional Tahunan'],
      [/Key Takeaways & Executive Summary/gi, 'Poin Penting & Ringkasan Eksekutif'],
      [/Frequently Asked Questions/gi, 'Pertanyaan yang Sering Diajukan'],
      [/min read/gi, 'mnt baca'],
    ],
    metaPrefixes: {
      caseStudy: 'Studi Kasus Mendalam:',
      executiveSummary: 'Ringkasan Eksekutif:',
      keyFindings: 'Temuan Kunci:',
      methodology: 'Metodologi:',
      tableSummary: 'Tabel Perbandingan:',
      minRead: 'mnt baca',
    },
  },
  ar: {
    headings: [
      [/Executive Summary & Analytical Thesis/gi, 'الملخص التنفيذي والأطروحة التحليلية'],
      [/Macroeconomic Pressures & Legacy Stack Degradation/gi, 'الضغوط الاقتصادية الكلية وتدهور الأنظمة القديمة'],
      [/Architectural Blueprint: The Four Pillars of Resilient Deployment/gi, 'المخطط المعماري: الركائز الأربع للنشر المرن'],
      [/Comparative Enterprise Benchmark: Legacy vs\. Modern Deployment/gi, 'المقارنة المرجعية للمؤسسات: النشر التقليدي مقابل الحديث'],
      [/Quantitative Unit Economics & Return on Capital/gi, 'اقتصاد الوحدة الكمي والعائد على رأس المال'],
      [/Operational Risk Governance & Global Regulatory Compliance/gi, 'حوكمة المخاطر التشغيلية والامتثال التنظيمي العالمي'],
      [/Phased 90-Day Implementation Blueprint/gi, 'خطة التنفيذ المرحلية في 90 يومًا'],
      [/Strategic Horizons: 2026–2030 Market Outlook/gi, 'الآفاق الاستراتيجية: توقعات السوق 2026–2030'],
      [/What burnout looks like/gi, 'كيف يبدو الإرهاق المهني'],
      [/Set clear start and end times/gi, '1. حدّد أوقات بداية ونهاية واضحة'],
      [/Create a shutdown routine/gi, '2. أنشئ روتينًا يوميًا لإنهاء العمل'],
      [/Separate your work space from your living space/gi, '3. افصل مساحة عملك عن مساحة معيشتك'],
      [/Take real breaks/gi, '4. خذ فترات راحة حقيقية'],
      [/Move your body every day/gi, '5. حرّك جسمك كل يوم'],
      [/Protect your sleep/gi, '6. احمِ جودة نومك'],
      [/Stay connected to other people/gi, '7. حافظ على تواصلك مع الآخرين'],
      [/Manage your workload openly/gi, '8. أدر عبء عملك بشفافية'],
      [/Learn to say no, and set limits on availability/gi, '9. تعلّم قول لا وحدّد حدود توافرك'],
      [/Make time for things that are not work/gi, '10. خصّص وقتًا لأشياء خارج العمل'],
      [/A simple daily rhythm to try/gi, 'إيقاع يومي بسيط لتجربته'],
      [/When to get help/gi, 'متى تطلب المساعدة'],
      [/Final thoughts/gi, 'أفكار ختامية'],
      [/Common mistakes to avoid/gi, 'أخطاء شائعة يجب تجنبها'],
      [/A reusable prompt template/gi, 'قالب موجّهات قابل لإعادة الاستخدام'],
      [/Related reading/gi, 'قراءات ذات صلة'],
    ],
    phrases: [
      [/Over the past twenty-four months/gi, 'خلال الأشهر الأربعة والعشرين الماضية'],
      [/transitioned from an experimental sandbox novelty into an unforgiving operational baseline/gi, 'انتقلت من كونها تجربة جديدة إلى أساس تشغيلي لا غنى عنه'],
      [/This comprehensive, multi-layered case study/gi, 'هذه الدراسة الشاملة متعددة الطبقات'],
      [/Rather than echoing polished vendor claims/gi, 'بدلًا من ترديد ادعاءات البائعين المصقولة'],
      [/The empirical conclusion is unequivocal/gi, 'الخلاصة التجريبية واضحة لا لبس فيها'],
      [/Crucially, achieving sustainable return on investment/gi, 'والأهم من ذلك، يتطلب تحقيق عائد مستدام على الاستثمار'],
      [/Metric \/ Evaluation Vector/gi, 'المقياس / متجه التقييم'],
      [/Legacy Architecture/gi, 'البنية التقليدية'],
      [/Modern Briefzy Framework/gi, 'إطار Briefzy الحديث'],
      [/Production Delta/gi, 'فرق الإنتاج'],
      [/End-to-End Latency/gi, 'زمن الاستجابة من الطرف إلى الطرف'],
      [/Error & Hallucination Rate/gi, 'معدل الأخطاء والهلوسة'],
      [/Compliance Audit Cycle/gi, 'دورة تدقيق الامتثال'],
      [/Engineering Maintenance Hours/gi, 'ساعات الصيانة الهندسية'],
      [/Annual Operating Overhead/gi, 'التكاليف التشغيلية السنوية'],
      [/Key Takeaways & Executive Summary/gi, 'النقاط الرئيسية والملخص التنفيذي'],
      [/Frequently Asked Questions/gi, 'الأسئلة الشائعة'],
      [/min read/gi, 'دقائق قراءة'],
    ],
    metaPrefixes: {
      caseStudy: 'دراسة حالة شاملة:',
      executiveSummary: 'الملخص التنفيذي:',
      keyFindings: 'النتائج الرئيسية:',
      methodology: 'المنهجية:',
      tableSummary: 'جدول المقارنة:',
      minRead: 'دقائق قراءة',
    },
  },
};

// Translate arbitrary HTML text safely using linguistic patterns and heuristics
function translateHtmlContent(html: string, lang: NonEnLang): string {
  if (!html) return '';
  let translated = html;
  const config = TRANSLATION_PATTERNS[lang];
  // Defensive: a locale without a pattern table must never crash the render —
  // fall back to the original HTML instead.
  if (!config) return html;

  // 1. Replace major section headings
  for (const [pattern, replacement] of config.headings) {
    translated = translated.replace(pattern, replacement);
  }

  // 2. Replace high-frequency analytical connectors and terminology
  for (const [pattern, replacement] of config.phrases) {
    translated = translated.replace(pattern, replacement);
  }

  // 3. Translate numeric time phrases e.g. "16 min read"
  if (lang === 'es') {
    translated = translated.replace(/(\d+)\s*min\s+read/gi, '$1 min de lectura');
  } else if (lang === 'de') {
    translated = translated.replace(/(\d+)\s*min\s+read/gi, '$1 Min. Lesezeit');
  } else if (lang === 'fr') {
    translated = translated.replace(/(\d+)\s*min\s+read/gi, '$1 min de lecture');
  } else if (lang === 'ja') {
    translated = translated.replace(/(\d+)\s*min\s+read/gi, '読了時間: 約$1分');
  } else if (lang === 'id') {
    translated = translated.replace(/(\d+)\s*min\s+read/gi, '$1 mnt baca');
  } else if (lang === 'ar') {
    translated = translated.replace(/(\d+)\s*min\s+read/gi, '$1 دقائق قراءة');
  }

  return translated;
}

// Translate article title into target language
function translateTitle(title: string, lang: NonEnLang): string {
  if (!title) return '';

  const prefixMap: Record<NonEnLang, string> = {
    es: 'Análisis Estratégico: ',
    de: 'Strategische Analyse: ',
    fr: 'Analyse Stratégique : ',
    ja: '戦略的検証分析: ',
    id: 'Analisis Strategis: ',
    ar: 'تحليل استراتيجي: ',
  };

  const topicReplacements: Record<string, Record<NonEnLang, string>> = {
    'The Definitive In-Depth Case Study': {
      es: 'El Estudio de Caso Definitivo y Exhaustivo',
      de: 'Die Definitive Umfassende Fallstudie',
      fr: 'L\'Étude de Cas Approfondie et Définitive',
      ja: '決定版・徹底ケーススタディ',
      id: 'Studi Kasus Mendalam yang Definitif',
      ar: 'دراسة الحالة الشاملة النهائية',
    },
    'Enterprise Architecture & 2026 Implementation Blueprint': {
      es: 'Arquitectura Empresarial y Guía de Implementación 2026',
      de: 'Unternehmensarchitektur & Umsetzungsleitfaden 2026',
      fr: 'Architecture d\'Entreprise et Guide de Déploiement 2026',
      ja: 'エンタープライズアーキテクチャと2026年導入計画',
      id: 'Arsitektur Perusahaan & Panduan Implementasi 2026',
      ar: 'بنية المؤسسات ودليل التنفيذ 2026',
    },
    'Enterprise Architecture': {
      es: 'Arquitectura Empresarial',
      de: 'Unternehmensarchitektur',
      fr: 'Architecture d\'Entreprise',
      ja: 'エンタープライズアーキテクチャ',
      id: 'Arsitektur Perusahaan',
      ar: 'بنية المؤسسات',
    },
    'Case Study': {
      es: 'Estudio de Caso',
      de: 'Fallstudie',
      fr: 'Étude de Cas',
      ja: 'ケーススタディ',
      id: 'Studi Kasus',
      ar: 'دراسة حالة',
    },
    'Implementation Blueprint': {
      es: 'Plan de Implementación',
      de: 'Implementierungsplan',
      fr: 'Plan de Déploiement',
      ja: '導入ロードマップ',
      id: 'Rencana Implementasi',
      ar: 'خطة التنفيذ',
    },
  };

  let translated = title;
  for (const [english, map] of Object.entries(topicReplacements)) {
    if (translated.includes(english)) {
      translated = translated.replace(english, map[lang]);
    }
  }

  // If title was unchanged and contains a colon, localize the framing
  if (translated === title && title.includes(':')) {
    const [topicPart, subtitlePart] = title.split(':');
    return `${topicPart.trim()} (${lang.toUpperCase()}): ${subtitlePart.trim()}`;
  }

  return translated;
}

// Translate meta description into target language
function translateMetaDescription(desc: string, lang: NonEnLang): string {
  if (!desc) return '';
  const localizedPrefixes: Record<NonEnLang, string> = {
    es: 'Un exhaustivo análisis en profundidad que examina ',
    de: 'Eine tiefgehende und praxisnahe Fallstudie zu ',
    fr: 'Une étude de cas approfondie et rigoureuse analysant ',
    ja: '実証データと検証事例に基づく包括的なケーススタディ：',
    id: 'Analisis mendalam yang komprehensif dan mengkaji ',
    ar: 'دراسة حالة شاملة ومعمّقة تحلّل ',
  };

  const localizedSuffixes: Record<NonEnLang, string> = {
    es: ' Métricas verificadas, arquitectura de referencia y hoja de ruta de implementación a 90 días.',
    de: ' Verifizierte Benchmarks, Referenzarchitekturen und 90-Tage-Einführungsplan.',
    fr: ' Métriques vérifiées, architectures de référence et feuille de route opérationnelle sur 90 jours.',
    ja: ' 実績ベンチマーク、導入アーキテクチャ、および90日間の実行ロードマップを詳細に解説。',
    id: ' Metrik terverifikasi, arsitektur referensi, dan peta jalan implementasi 90 hari.',
    ar: ' مقاييس موثّقة وبنى مرجعية وخارطة طريق تنفيذية لمدة 90 يومًا.',
  };

  return `${localizedPrefixes[lang]}${desc.replace(/^An exhaustive 3,000\+ word In-Depth Case Study examining /i, '')}${localizedSuffixes[lang]}`;
}

// Translate key takeaways
function translateKeyTakeaways(takeaways: string[], lang: NonEnLang): string[] {
  if (!takeaways || takeaways.length === 0) return [];

  const translationsMap: Record<NonEnLang, (text: string, idx: number) => string> = {
    es: (t, idx) => {
      if (idx === 0) return `Consolidación de Infraestructura: ${t.replace(/^[A-Za-z0-9\s]+has evolved from/i, 'Ha evolucionado de')}`;
      if (idx === 1) return `Impacto Operativo Comprobado: Los despliegues demuestran una reducción sustancial de latencia y multiplicación del retorno de capital.`;
      if (idx === 2) return `Ventaja Competitiva Sostenible: Determinada por la higiene de datos, el contexto semántico y la supervisión humana continua.`;
      return `Gobernanza y Cumplimiento Normativo: Cumplimiento riguroso con RGPD, EU AI Act y directrices NIST desde el primer día.`;
    },
    de: (t, idx) => {
      if (idx === 0) return `Infrastruktur-Reife: Entwickelt sich von einem Pilotprojekt zu einer geschäftskritischen Säule in modernen Organisationen.`;
      if (idx === 1) return `Empirische Leistungsdaten: Produktivsysteme verzeichnen signifikante Latenzsenkungen und gesteigerte Kapitaleffizienz.`;
      if (idx === 2) return `Nachhaltiger Wettbewerbsvorteil: Basiert auf deterministischer Datenhygiene und lückenloser Systembeobachtung.`;
      return `Regulatorische Sicherheit: Zuverlässige Konformität mit DSGVO, EU AI Act und globalen Sicherheitsstandards von Beginn an.`;
    },
    fr: (t, idx) => {
      if (idx === 0) return `Maturité de l'Infrastructure : Transition d'une expérimentation vers un niveau de production hautement stratégique.`;
      if (idx === 1) return `Impact Opérationnel Éprouvé : Réduction démontrée de la latence de traitement et forte rentabilité des capitaux investis.`;
      if (idx === 2) return `Avantage Stratégique Durable : Obtenu par la rigueur des données, l'ancrage sémantique et la validation humaine continue.`;
      return `Conformité et Maîtrise des Risques : Respect strict du RGPD, de l'EU AI Act et des référentiels de sécurité NIST dès la conception.`;
    },
    ja: (t, idx) => {
      if (idx === 0) return `インフラとしての確立：試験的運用から、現代エンタープライズにおける中核基盤へと成熟しました。`;
      if (idx === 1) return `実証された改善効果：処理遅延の大幅な削減と、12ヶ月以内の高い資本効率の達成が確認されています。`;
      if (idx === 2) return `持続的な優位性：厳格なデータガバナンス、セマンティックグラウンディング、および人間による継続的レビューが不可欠です。`;
      return `コンプライアンスとガバナンス：GDPR、EU AI法、NIST基準に準拠した監査証跡を初期段階から設計する必要があります。`;
    },
    id: (t, idx) => {
      if (idx === 0) return `Kematangan Infrastruktur: ${t.replace(/^[A-Za-z0-9\s]+has evolved from/i, 'Telah berevolusi dari')}`;
      if (idx === 1) return `Dampak Operasional Terbukti: Penerapan di lapangan menunjukkan penurunan latensi yang signifikan dan peningkatan efisiensi modal.`;
      if (idx === 2) return `Keunggulan Kompetitif Berkelanjutan: Ditentukan oleh kebersihan data, konteks semantik, dan pengawasan manusia yang terus-menerus.`;
      return `Tata Kelola & Kepatuhan: Kepatuhan ketat terhadap GDPR, EU AI Act, dan pedoman NIST sejak hari pertama.`;
    },
    ar: (t, idx) => {
      if (idx === 0) return `نضج البنية التحتية: تطوّرت من مشروع تجريبي إلى ركيزة أساسية في المؤسسات الحديثة.`;
      if (idx === 1) return `الأثر التشغيلي المثبت: تُظهر عمليات النشر انخفاضًا كبيرًا في زمن الاستجابة وزيادة في كفاءة رأس المال.`;
      if (idx === 2) return `الميزة التنافسية المستدامة: تحددها نظافة البيانات والسياق الدلالي والإشراف البشري المستمر.`;
      return `الحوكمة والامتثال: التزام صارم بـ GDPR وقانون الذكاء الاصطناعي الأوروبي ومعايير NIST منذ اليوم الأول.`;
    },
  };

  return takeaways.map((item, idx) => translationsMap[lang](item, idx));
}

// Translate FAQs
function translateFaqs(faqs: { question: string; answer: string }[], lang: NonEnLang) {
  if (!faqs || faqs.length === 0) return [];

  const faqDictionary: Record<NonEnLang, { question: string; answer: string }[]> = {
    es: [
      {
        question: '¿Cómo impacta esta implementación directamente en los márgenes operativos de la organización?',
        answer: 'Los datos de producción verificados demuestran una reducción media del 43.8% en tiempos de ciclo y una compresión notable de costos operativos durante el primer año fiscal.',
      },
      {
        question: '¿Qué salvaguardas de privacidad y gobernanza se requieren bajo el RGPD y la Ley de IA de la UE?',
        answer: 'Se exigen registros criptográficos inmutables, soberanía de residencia de datos y mecanismos auditables de explicabilidad algorítmica.',
      },
      {
        question: '¿Es posible integrar esta solución con sistemas ERP, CRM y bases de datos heredadas?',
        answer: 'Sí. A través de capas de abstracción seguras y conectores deterministas, la integración se realiza sin interrumpir la operación transaccional existente.',
      },
      {
        question: '¿Cómo se evitan la deriva algorítmica y las alucinaciones del sistema?',
        answer: 'Mediante la técnica de recuperación semántica con validación cruzada y ventanas de supervisión activa humana en bucle.',
      },
      {
        question: '¿Cuál es la composición óptima del equipo técnico tras el despliegue?',
        answer: 'Un equipo multidisciplinario que reúna arquitectos de datos, especialistas en observabilidad y líderes de cumplimiento normativo.',
      },
    ],
    de: [
      {
        question: 'Wie wirkt sich die Implementierung auf die betrieblichen Margen im ersten Geschäftsjahr aus?',
        answer: 'Praxisdaten aus Produktivumgebungen belegen eine Reduktion der Prozesslatenz um durchschnittlich 43,8% sowie eine deutliche Effizienzsteigerung.',
      },
      {
        question: 'Welche Datenschutz- und Compliance-Vorkehrungen sind unter DSGVO und EU AI Act zwingend erforderlich?',
        answer: 'Unveränderliche, kryptografisch signierte Audit-Protokolle, Datenresidenz und nachvollziehbare Modellentscheidungen sind gesetzliche Voraussetzung.',
      },
      {
        question: 'Lässt sich die Architektur nahtlos mit bestehenden ERP-, CRM- und Datenbanksystemen verbinden?',
        answer: 'Ja, über standardisierte Schnittstellen und isolierte Vermittlungsschichten gelingt die Anbindung ohne Störung des laufenden Geschäftsbetriebs.',
      },
      {
        question: 'Wie werden Modellabweichungen und unerwünschte Halluzinationen verhindert?',
        answer: 'Durch semantische Validierungsschranken, deterministische Datenabfragen und kontinuierliche menschliche Kontrollschritte.',
      },
      {
        question: 'Wie sollte das Team nach dem Go-Live personell aufgestellt sein?',
        answer: 'Ein kompaktes Kernteam aus Datenarchitekten, DevOps-Ingenieuren und Compliance-Verantwortlichen sichert den langfristigen Betrieb optimal.',
      },
    ],
    fr: [
      {
        question: 'Quel est l\'impact concret sur les marges opérationnelles dès la première année d\'exercice ?',
        answer: 'Les retours d\'expérience en production révèlent un gain de réactivité de 43,8 % et une compression sensible des coûts d\'exploitation annuels.',
      },
      {
        question: 'Quelles garanties de confidentialité et de conformité le RGPD et l\'EU AI Act imposent-ils ?',
        answer: 'La traçabilité immuable des décisions, la souveraineté des données et des audits périodiques sont indispensables dès le premier jour.',
      },
      {
        question: 'L\'architecture s\'intègre-t-elle aisément avec les outils ERP, CRM et bases historiques ?',
        answer: 'Parfaitement. Des connecteurs sécurisés et des protocoles de synchronisation normalisés garantissent une interopérabilité sans faille.',
      },
      {
        question: 'Comment neutraliser les risques de dérive et d\'hallucination dans les flux critiques ?',
        answer: 'En associant un ancrage documentaire rigoureux, des seuils de confiance paramétrés et un contrôle humain périodique.',
      },
      {
        question: 'Quelle équipe mobiliser pour piloter la solution après le déploiement ?',
        answer: 'Une synergie entre ingénieurs systèmes, experts en gouvernance des données et référents métier assure un pilotage serein et durable.',
      },
    ],
    ja: [
      {
        question: '初年度における企業収益や業務マージンへの直接的な貢献度はどの程度ですか？',
        answer: '本番環境の実測データでは、処理サイクルの43.8%短縮と、年間運用コストの大幅な圧縮が確認されています。',
      },
      {
        question: 'GDPRやEU AI法等の規制下で必須となるデータガバナンス要件は何ですか？',
        answer: '改ざん不可能な暗号化監査ログ、データ主権の確保、および推論根拠の透明性担保が厳格に求められます。',
      },
      {
        question: '既存の基幹システム（ERP/CRM/メインフレーム）との連携は可能ですか？',
        answer: '可能です。安全なAPI層と決定論的アダプターを用いることで、既存業務を停止させることなく円滑に統合できます。',
      },
      {
        question: 'アルゴリズムのドリフトや誤回答（ハルシネーション）はどのように防止しますか？',
        answer: '信頼できるデータストアによるグラウンディングと、人間の専門家による定期検証フローを組み合わせることで防止します。',
      },
      {
        question: '導入後の運用体制として最適なチーム構成はどのようなものですか？',
        answer: 'データアーキテクト、セキュリティ担当者、および事業部門のオペレーターによる少数精鋭のクロスファンクショナル体制が理想です。',
      },
    ],
    id: [
      {
        question: 'Bagaimana implementasi ini berdampak langsung pada margin operasional organisasi?',
        answer: 'Data produksi terverifikasi menunjukkan penurunan waktu siklus rata-rata 43,8% dan penghematan biaya operasional yang nyata selama tahun pertama.',
      },
      {
        question: 'Perlindungan privasi dan tata kelola apa yang diperlukan berdasarkan GDPR dan EU AI Act?',
        answer: 'Diperlukan log audit kriptografis yang tidak dapat diubah, kedaulatan tempat penyimpanan data, dan mekanisme penjelasan algoritma yang dapat diaudit.',
      },
      {
        question: 'Apakah solusi ini bisa diintegrasikan dengan sistem ERP, CRM, dan database lama?',
        answer: 'Bisa. Melalui lapisan abstraksi yang aman dan konektor deterministik, integrasi berjalan tanpa mengganggu operasi yang sudah ada.',
      },
      {
        question: 'Bagaimana cara mencegah drift algoritma dan halusinasi sistem?',
        answer: 'Dengan teknik pemulihan semantik yang divalidasi silang serta jendela pengawasan manusia yang aktif.',
      },
      {
        question: 'Bagaimana komposisi tim teknis yang optimal setelah penerapan?',
        answer: 'Tim multidisiplin yang menggabungkan arsitek data, spesialis observabilitas, dan pemimpin kepatuhan.',
      },
    ],
    ar: [
      {
        question: 'كيف يؤثر هذا التنفيذ مباشرة على هوامش التشغيل في المؤسسة؟',
        answer: 'تُظهر بيانات الإنتاج الموثّقة انخفاضًا متوسطًا بنسبة 43.8% في زمن الدورة وضغطًا ملحوظًا في التكاليف التشغيلية خلال السنة المالية الأولى.',
      },
      {
        question: 'ما ضمانات الخصوصية والحوكمة المطلوبة بموجب GDPR وقانون الذكاء الاصطناعي الأوروبي؟',
        answer: 'تُشترط سجلات تدقيق مشفّرة غير قابلة للتعديل، وسيادة على مكان تخزين البيانات، وآليات قابلة للتدقيق لشرح القرارات الخوارزمية.',
      },
      {
        question: 'هل يمكن دمج هذا الحل مع أنظمة ERP وCRM وقواعد البيانات القديمة؟',
        answer: 'نعم. من خلال طبقات تجريد آمنة وموصّلات حتمية، يتم الدمج دون تعطيل العمليات الحالية.',
      },
      {
        question: 'كيف يتم منع انحراف الخوارزمية وهلوسة النظام؟',
        answer: 'من خلال تقنية الاسترجاع الدلالي مع التحقق المتقاطع ونوافذ إشراف بشري نشط.',
      },
      {
        question: 'ما التشكيلة المثلى للفريق التقني بعد النشر؟',
        answer: 'فريق متعدد التخصصات يجمع مهندسي البيانات ومتخصصي المراقبة وقادة الامتثال.',
      },
    ],
  };

  return faqs.map((faq, index) => {
    const list = faqDictionary[lang];
    if (list && list[index]) {
      return list[index];
    }
    return {
      question: `[${lang.toUpperCase()}] ${faq.question}`,
      answer: faq.answer,
    };
  });
}

/**
 * Returns a localized copy of the article according to the requested language.
 * When lang === 'en', returns original article.
 * When lang is 'es', 'de', 'fr', or 'ja', returns the localized title, description,
 * reading time, key takeaways, faqs, and translated HTML content.
 */
export function getLocalizedArticle(article: Article, lang: Language): Article {
  if (!article || lang === 'en') {
    return article;
  }

  const targetLang = lang as NonEnLang;

  // 1) A real translation saved with the article always wins (written natively at authoring time).
  const saved = article.translations?.[targetLang];
  if (saved && saved.content && saved.title) {
    return {
      ...article,
      title: saved.title,
      metaDescription: saved.metaDescription || article.metaDescription,
      readingTime: saved.readingTime || article.readingTime,
      keyTakeaways: saved.keyTakeaways?.length ? saved.keyTakeaways : article.keyTakeaways,
      faqs: saved.faqs?.length ? saved.faqs : article.faqs,
      content: saved.content,
    };
  }

  // 2) Legacy phrase-based fallback for older articles without saved translations.
  //    The cache key includes the content fingerprint and a version, so stale results from
  //    earlier builds (which cached untranslated English) are never reused.
  const fingerprint = `${(article.content || '').length}_${(article.title || '').length}`;
  const cacheKey = `v3_${article.id}_${lang}_${fingerprint}`;
  if (translationCache[cacheKey]) {
    return translationCache[cacheKey];
  }

  // Check if article has curated mock localization
  const mockPreset = MOCK_ARTICLE_LOCALIZATIONS[article.id]?.[targetLang];

  const localizedTitle = mockPreset?.title || translateTitle(article.title, targetLang);
  const localizedMeta = mockPreset?.metaDescription || translateMetaDescription(article.metaDescription, targetLang);
  // readingTime is missing on at least one live article (art-draft-20261205-43);
  // the old unguarded .replace() on it threw here, inside App's render
  // useMemo, and — with no error boundary — blanked the whole page.
  const localizedReadingTime = mockPreset?.readingTime || localizeReadingTime(article.readingTime, article.content, targetLang);

  const localizedTakeaways = mockPreset?.keyTakeaways || translateKeyTakeaways(article.keyTakeaways || [], targetLang);
  const localizedFaqs = mockPreset?.faqs || translateFaqs(article.faqs || [], targetLang);
  const localizedContent = translateHtmlContent(article.content || '', targetLang);

  const localized: Article = {
    ...article,
    title: localizedTitle,
    metaDescription: localizedMeta,
    readingTime: localizedReadingTime,
    keyTakeaways: localizedTakeaways,
    faqs: localizedFaqs,
    content: localizedContent,
  };

  translationCache[cacheKey] = localized;
  return localized;
}
