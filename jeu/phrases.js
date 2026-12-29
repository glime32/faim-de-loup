// Tout ce que dit le narrateur. Une clé = un moment, plusieurs phrases = on alterne. Le fichier du son est tele/voix/VOIX/CLÉ-RANG.mp3.
// Aucun prénom : la voix est enregistrée d'avance, les prénoms s'affichent.
// Qui raconte, au choix. La première sert tant que personne n'a choisi.
const VOIX = { croquemort: "Le croque-mort", vieux: "Le vieux", comedien: "Le comédien", patron: "Le patron de bar" };
const PHRASES = {
  accueil: ["Approchez. Il reste de la place au village. Il y en a un peu plus chaque matin."],
  depart: ["Tout le monde est là. Regardez-vous bien : vous ne serez plus jamais au complet."],
  cartes: ["Votre téléphone sait ce que vous êtes. Regardez-le en secret, et gardez la même tête."],
  premiere_nuit: ["Première nuit. Personne ne mourra. Les loups font connaissance, c'est la moindre des politesses."],
  nuit: [
    "On ferme les volets. Ça n'a jamais arrêté personne, mais ça rassure.",
    "La nuit tombe. Quelqu'un ici n'a pas sommeil. Il a faim.",
    "Encore une nuit. Dites-vous bonsoir, au cas où.",
    "Éteignez tout. Ce qui rôde dehors y voit très bien.",
  ],
  decision: [
    "Quelque chose a gratté à une porte. Décidez, et vite.",
    "Un dernier geste avant le jour. Après, il sera trop tard. Comme d'habitude.",
    "Quelqu'un a choisi. Quelqu'un d'autre va moins bien dormir.",
  ],
  aube_premiere: ["Bien dormi ? Tant mieux. C'était la dernière nuit tranquille."],
  aube_personne: [
    "Le jour se lève, et tout le monde aussi. Profitez-en.",
    "Personne ne manque. Quelqu'un est resté sur sa faim.",
    "Tout le monde est vivant. C'est presque décevant.",
  ],
  aube_un: [
    "Le jour revient. Pas pour tout le monde.",
    "Une porte est restée ouverte. À l'intérieur, plus personne n'a froid.",
    "Il y aura une part de plus au petit déjeuner.",
  ],
  aube_plusieurs: [
    "Plusieurs lits sont vides ce matin. Le menuisier va faire une bonne semaine.",
    "Comptez-vous. Voilà. Recomptez, maintenant.",
  ],
  ombre_loup: ["Une ombre à la fenêtre, avec de grandes oreilles. Demandez à l'allumeur."],
  ombre_humain: ["Une ombre à la fenêtre, avec deux oreilles bien sages. Demandez à l'allumeur."],
  debat: [
    "À vous de parler. Et de mentir, pour les concernés.",
    "Trois minutes pour trouver un coupable. À défaut, quelqu'un fera l'affaire.",
    "Accusez-vous calmement. Les cris, c'est pour la nuit.",
  ],
  trente: ["Plus que trente secondes. C'est long, quand on est innocent."],
  vote: [
    "Assez parlé. Désignez quelqu'un. De préférence, un coupable.",
    "C'est l'heure du vote. Une erreur, ça se regrette toute la nuit.",
  ],
  levee: ["Préparez vos mains, et visez bien. Un. Deux. Trois."],
  egalite: ["Le village n'arrive pas à choisir. Quelque part, quelqu'un vous remercie."],
  verdict: [
    "Le village a tranché. Voyons si c'était une bonne idée.",
    "La décision est prise. Il ne reste plus qu'à la regretter.",
    "Retournez-vous, qu'on voie qui vous étiez.",
  ],
  etait_loup: ["C'était bien un loup. Bravo. Ça arrive.", "Un loup de moins à nourrir."],
  pas_loup: ["Ce n'était pas un loup. Il fallait bien que ça tombe sur quelqu'un.", "Ce n'était pas un loup. Les vrais ont trouvé ça très drôle."],
  chasseur: ["Le chasseur s'en va. Il lui reste une balle, et peu de patience."],
  chasseur_rien: ["Le coup n'est pas parti. Par ici, on appelle ça de la chance."],
  amoureux: ["Deux cœurs, un seul cercueil. Le village fait des économies."],
  fantome: ["Les morts gardent leur téléphone. Et leurs rancunes."],
  fin_village: ["Plus un seul loup. Vous pouvez dormir. Enfin, ceux qui restent."],
  fin_loups: ["Les loups ont gagné. Le village était charmant, et très nourrissant."],
  fin_amoureux: ["Il ne reste qu'eux deux. L'amour a gagné. Le village, un peu moins."],
  fin_personne: ["Il ne reste personne. C'est calme, maintenant."],
  fin_arret: ["On s'arrête là. Les loups garderont un souvenir de vous."],
  reprise: ["Nous en étions là. Les morts sont restés morts, j'ai vérifié."],
};
if (typeof module !== "undefined") module.exports = PHRASES;
