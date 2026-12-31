// Everyday-language wording for the plain view.
// Names, dates, links and skills come from src/api/data.ts. Only the retelling lives here,
// so when a number changes in data.ts, check the matching sentence below.

export const education = {
  start: { title: 'I started a degree in computer science', when: 'July 2017' },
  end: {
    title: 'I graduated',
    when: 'September 2021',
    text: 'Bachelor of Technology in Computer Science and Engineering, from Dr. Babasaheb Ambedkar Technological University in Nagpur, Maharashtra.',
  },
};

// picture names are in dots.ts. Where a picture stands for a number, it has that many dots.
export const work = {
  intro: 'I look after the parts of an app that people never see but always notice when they break.',
  moments: [
    {
      title: 'Room for 5,000 people at once',
      text: 'I built systems that more than 5,000 people can use at the same time, and brought server costs down by 25%.',
      picture: 'crowd',
      caption: 'Every dot is one person. There are 5,000.',
    },
    {
      title: 'Signing in just works',
      text: 'I designed the sign-in that connects to company accounts. It succeeds 99.8% of the time, with no security breaches in two years.',
      picture: 'signins',
      caption: 'Out of every 500 sign-ins, 499 go straight through.',
    },
    {
      title: 'Less waiting',
      text: 'I cut the response time of the main requests by 40%. Each bar takes as long to fill as the real request took.',
      picture: 'waiting',
      caption: 'Every dot is a thousandth of a second. The pale ones are the wait I removed.',
      race: { before: 1200, after: 720 },
    },
    {
      title: 'Less paperwork',
      text: 'I connected tools like Zoom, DocuSign and Vertex Tax, so signature updates, survey replies and regional tax are handled automatically.',
      picture: 'connected',
      caption: 'Five outside services, connected to one system.',
    },
  ],
};

// scene is what the character does beside it: see chapters in poses.ts.
export const projects: Record<string, { headline: string; text: string; scene: string; pictures: [string, string] }> = {
  'proj-2': {
    headline: 'Moving insurance claims along',
    scene: 'umbrella',
    pictures: ['2022', 'umbrella'],
    text: 'A platform that handles more than 10,000 claims a month. Each claim now takes 40% less time to process, and the service is up 99.95% of the time.',
  },
  'proj-1': {
    headline: 'Giving schools their time back',
    scene: 'teach',
    pictures: ['2023', 'school'],
    text: 'Admissions, payments and attendance in one place, for 3 institutions and more than 5,000 people a month. It saves 60 hours of manual work every week.',
  },
  'proj-3': {
    headline: 'A marketplace for used cars',
    scene: 'drive',
    pictures: ['car', 'car'],
    text: 'I built the engine behind the site and the admin area where the cars on sale are managed.',
  },
};

// Oldest first, because the page is read as a journey.
export const projectOrder = ['proj-2', 'proj-1', 'proj-3'];

// His own projects, shown in the learning chapter. Titles, links and tools come from data.ts.
export const builds = [
  {
    id: 'proj-4',
    summary: 'Hands a teammate your running project, database included, without putting it online.',
    headline: 'Share a working project, not just its files',
    text: 'Showing a teammate something you are still building usually means putting it online first. LocalSync sends a complete, working copy straight to their computer instead.',
    action: 'Download LocalSync',
    steps: [
      { title: 'Pack it', picture: 'pack', text: 'LocalSync takes a snapshot of the project, including changes you have not saved to Git and a copy of the database.' },
      { title: 'Send it', picture: 'send', text: 'It goes to your teammate over the same Wi-Fi, a small relay server, or your own Google Drive.' },
      { title: 'They look first', picture: 'review', text: 'Nothing runs until your teammate has reviewed what arrived.' },
      { title: 'They press Run', picture: 'run', text: 'The project starts in its own sealed-off space on their computer. When you push an update, only the changed files are sent.' },
    ],
  },
  {
    id: 'proj-5',
    summary: 'Lets anyone chat with open AI models for free, in their own Google account.',
    headline: 'Try AI models without paying or installing',
    text: 'Colab Model Chat is a website that lists open AI models by what they are good at. Each one opens as a chat that runs on a free Google computer.',
    action: 'Try Colab Model Chat',
    steps: [
      { title: 'Pick a model', picture: 'pick', text: 'Models are grouped by purpose, and the list refreshes itself every day.' },
      { title: 'Press Run all', picture: 'run', text: "The model starts in the visitor's own Google Colab, which takes a few minutes." },
      { title: 'Chat', picture: 'chat', text: 'A chat window opens right inside the page.' },
      { title: 'Ask about a file', picture: 'file', text: 'It reads PDF, Word, Excel and code files, and says which parts it did and did not read.' },
    ],
  },
];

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
