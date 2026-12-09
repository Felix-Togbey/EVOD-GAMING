export const categoryLabels = {
  community: 'Community News',
  updates: 'Game Updates',
  esports: 'Esports',
  gaming: 'Gaming News',
};

export const labelFor = (category) => categoryLabels[category] || category;
