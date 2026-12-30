// Everyday-language wording for the plain view.
// Names, dates, links and skills come from src/api/data.ts. Only the retelling lives here,
// so when a number changes in data.ts, check the matching sentence below.

export const education = {
  start: { year: '2017', title: 'I started a degree in computer science', when: 'July 2017' },
  end: {
    title: 'I graduated',
    when: 'September 2021',
    text: 'Bachelor of Technology in Computer Science and Engineering, from Dr. Babasaheb Ambedkar Technological University in Nagpur, Maharashtra.',
  },
};

export const work = {
  year: '2022',
  intro: 'I look after the parts of an app that people never see but always notice when they break.',
  moments: [
    {
      title: 'Room for 5,000 people at once',
      text: 'I built systems that more than 5,000 people can use at the same time, and brought server costs down by 25%.',
    },
    {
      title: 'Signing in just works',
      text: 'I designed the sign-in that connects to company accounts. It succeeds 99.8% of the time, with no security breaches in two years.',
    },
    {
      title: 'Less waiting',
      text: 'I cut the response time of the main requests by 40%. Each bar takes as long to fill as the real request took.',
      race: { before: 1200, after: 720 },
    },
    {
      title: 'Less paperwork',
      text: 'I connected tools like Zoom, DocuSign and Vertex Tax, so signature updates, survey replies and regional tax are handled automatically.',
    },
  ],
};

// scene is what the character does beside it: see chapters in poses.ts.
export const projects: Record<string, { headline: string; text: string; scene: string }> = {
  'proj-2': {
    headline: 'Moving insurance claims along',
    scene: 'umbrella',
    text: 'A platform that handles more than 10,000 claims a month. Each claim now takes 40% less time to process, and the service is up 99.95% of the time.',
  },
  'proj-1': {
    headline: 'Giving schools their time back',
    scene: 'teach',
    text: 'Admissions, payments and attendance in one place, for 3 institutions and more than 5,000 people a month. It saves 60 hours of manual work every week.',
  },
  'proj-3': {
    headline: 'A marketplace for used cars',
    scene: 'drive',
    text: 'I built the engine behind the site and the admin area where the cars on sale are managed.',
  },
};

// Oldest first, because the page is read as a journey.
export const projectOrder = ['proj-2', 'proj-1', 'proj-3'];

export const skillsInPlainWords: Record<string, string> = {
  Languages: 'What I write in',
  Frameworks: 'What I build on',
  Architecture: 'How I keep big systems manageable',
  'API & Integrations': 'Getting different apps to talk',
  'Messaging & Caching': 'Staying quick when it gets busy',
  'Cloud & DevOps': 'Putting it online and keeping it there',
  Databases: 'Where the information lives',
  Tools: 'What I use every day',
};
