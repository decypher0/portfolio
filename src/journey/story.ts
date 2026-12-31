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
export const services = ['Zoom', 'DocuSign', 'PayPal', 'Stripe', 'Okta', 'Azure AD', 'AI chatbots', 'Vertex Tax', 'SurveySparrow'];

export const work: { moments: { figure?: string; title: string; note?: string; picture: string; caption: string; race?: { before: number; after: number }; services?: string[] }[] } = {
  moments: [
    { figure: '5,000+', title: 'people using it at the same time', note: 'And server costs went down by 25%.', picture: 'crowd', caption: 'Every dot is one person. There are 5,000.' },
    { figure: '99.8%', title: 'of sign-ins go straight through', note: 'With no security breaches in two years.', picture: 'signins', caption: 'Out of every 500 sign-ins, 499 go straight through.' },
    { figure: '40%', title: 'less waiting', picture: 'waiting', caption: 'Every dot is a thousandth of a second. The pale ones are the wait I removed.', race: { before: 1200, after: 720 } },
    { title: 'Connected to the services companies already use', note: 'Payments, single sign-on, signatures, meetings and AI chat.', picture: 'connected', caption: "Some of the services I've connected.", services },
  ],
};

// scene is what the character does beside it: see chapters in poses.ts.
export const projects: Record<string, { headline: string; text: string; scene: string; pictures: [string, string] }> = {
  'proj-2': {
    headline: 'Moving insurance claims along',
    scene: 'umbrella',
    pictures: ['2024', 'umbrella'],
    text: 'A platform that handles more than 10,000 claims a month. Each claim now takes 40% less time to process, and the service is up 99.95% of the time.',
  },
  'proj-1': {
    headline: 'Giving schools their time back',
    scene: 'teach',
    pictures: ['2022', 'school'],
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
export const projectOrder = ['proj-1', 'proj-2', 'proj-3'];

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

// Names must exist in brands.tsx. The full list with versions is in the tech view.
export const toolbox = [
  { title: 'What I write in', items: ['Java', 'Python', 'JavaScript', 'SQL'] },
  { title: 'What I build on', items: ['Spring Boot', 'Spring Cloud', 'Spring Security', 'Hibernate', 'FastAPI'] },
  { title: 'Where the information lives', items: ['MySQL', 'PostgreSQL', 'DynamoDB', 'Redis', 'Kafka'] },
  { title: 'Teaching it to think', items: ['PyTorch', 'scikit-learn', 'Pandas', 'LangChain', 'Hugging Face'] },
  { title: 'Putting it online', items: ['AWS', 'Docker', 'Jenkins', 'GitHub Actions', 'Linux'] },
  { title: 'What I use every day', items: ['IntelliJ IDEA', 'Postman', 'Swagger', 'JUnit', 'Liquibase'] },
];

// In public/resume.
export const resumes = [
  { title: 'Backend resume', file: 'resume/gaurav-habad-backend-resume.pdf' },
  { title: 'AI engineer resume', file: 'resume/gaurav-habad-ai-engineer-resume.pdf' },
];
