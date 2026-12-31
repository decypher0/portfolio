import { Experience, Profile, Project, SkillCategory } from '../types';
import { api } from './client';

export type EndpointId = 'profile' | 'experience' | 'skills' | 'projects';

export interface Endpoint {
  id: EndpointId;
  path: string;
  title: string;
  description: string;
  params: { name: string; type: string; description: string; example: string }[];
  returns: string;
  fields: [name: string, type: string][];
}

export const BASE_URL = 'https://api.myportfolio.com';

export const endpoints: Endpoint[] = [
  {
    id: 'profile',
    path: '/v1/profile',
    title: 'Profile',
    description: 'Who I am, what I do and how to reach me.',
    params: [],
    returns: 'object',
    fields: [
      ['name', 'string'], ['title', 'string'], ['email', 'string'], ['phone', 'string'],
      ['summary', 'string'], ['education', 'string'], ['github', 'url'], ['linkedin', 'url'],
    ],
  },
  {
    id: 'experience',
    path: '/v1/experience',
    title: 'Experience',
    description: 'The roles I have held and what I delivered in each.',
    params: [{ name: 'sort', type: 'asc | desc', description: 'Order of the roles. Newest first by default.', example: 'desc' }],
    returns: 'array',
    fields: [['id', 'string'], ['role', 'string'], ['company', 'string'], ['period', 'string'], ['highlights', 'string[]']],
  },
  {
    id: 'skills',
    path: '/v1/skills',
    title: 'Skills',
    description: 'The languages, frameworks and tools I work with, by category.',
    params: [],
    returns: 'array',
    fields: [['category', 'string'], ['items', 'string[]']],
  },
  {
    id: 'projects',
    path: '/v1/projects',
    title: 'Projects',
    description: 'What I have built and the design decisions behind it.',
    params: [
      { name: 'tech', type: 'string', description: 'Only projects that use this technology.', example: 'AWS' },
      { name: 'limit', type: 'integer', description: 'Maximum number of projects to return.', example: '2' },
    ],
    returns: 'array',
    fields: [
      ['id', 'string'], ['title', 'string'], ['date', 'string, optional'], ['description', 'string'],
      ['architectureDecisions', 'string[]'], ['techStack', 'string[]'], ['githubLink', 'url'], ['liveLink', 'url'],
    ],
  },
];

export const getEndpoint = (id: EndpointId) => endpoints.find((e) => e.id === id)!;

/** Splits a URL or bare path into its path and query, ignoring the host. */
export function parseUrl(url: string) {
  const [path, query = ''] = url.trim().replace(/^https?:\/\/[^/?]*/, '').split('?');
  return { path: path.replace(/\/+$/, ''), query: new URLSearchParams(query) };
}

export type ApiBody = Profile | Experience[] | SkillCategory[] | Project[] | { error: string };

export interface ApiResponse {
  status: 200 | 400 | 404;
  endpoint: EndpointId | null;
  body: ApiBody;
  ms: number;
  bytes: number;
}

async function resolve(url: string): Promise<Pick<ApiResponse, 'status' | 'endpoint' | 'body'>> {
  const { path, query } = parseUrl(url);
  const id = endpoints.find((e) => e.path === path)?.id ?? null;

  switch (id) {
    case 'profile':
      return { status: 200, endpoint: id, body: await api.getProfile() };
    case 'skills':
      return { status: 200, endpoint: id, body: await api.getSkills() };
    case 'experience': {
      const sort = query.get('sort') || 'desc';
      if (sort !== 'asc' && sort !== 'desc') {
        return { status: 400, endpoint: id, body: { error: "sort must be 'asc' or 'desc'" } };
      }
      const roles = await api.getExperience(); // stored newest first
      return { status: 200, endpoint: id, body: sort === 'asc' ? [...roles].reverse() : roles };
    }
    case 'projects': {
      const limit = query.get('limit');
      if (limit && !/^[1-9]\d*$/.test(limit)) {
        return { status: 400, endpoint: id, body: { error: 'limit must be a whole number above 0' } };
      }
      const tech = query.get('tech')?.trim().toLowerCase();
      const projects = (await api.getProjects()).filter(
        (p) => !tech || p.techStack.some((t) => t.toLowerCase().includes(tech)),
      );
      return { status: 200, endpoint: id, body: limit ? projects.slice(0, Number(limit)) : projects };
    }
    default:
      return {
        status: 404,
        endpoint: null,
        body: { error: `No endpoint at ${path || '/'}. Try ${endpoints.map((e) => e.path).join(', ')}` },
      };
  }
}

export async function request(url: string): Promise<ApiResponse> {
  const start = performance.now();
  const result = await resolve(url);
  return {
    ...result,
    ms: Math.round(performance.now() - start),
    bytes: new TextEncoder().encode(JSON.stringify(result.body)).length,
  };
}

export const statusText = { 200: 'OK', 400: 'Bad Request', 404: 'Not Found' } as const;
