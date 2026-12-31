import { IconType } from 'react-icons';
import { FaAws, FaChartSimple, FaDatabase, FaFileSignature, FaJava, FaReceipt, FaRobot } from 'react-icons/fa6';
import {
  SiApachekafka, SiDocker, SiFastapi, SiGithubactions, SiHibernate, SiHuggingface, SiIntellijidea, SiJavascript, SiJenkins, SiJunit5,
  SiLangchain, SiLinux, SiLiquibase, SiMysql, SiOkta, SiPandas, SiPaypal, SiPostgresql, SiPostman, SiPython, SiPytorch, SiRedis,
  SiScikitlearn, SiSpring, SiSpringboot, SiSpringsecurity, SiStripe, SiSwagger, SiZoom,
} from 'react-icons/si';
import { VscAzure } from 'react-icons/vsc';

const DARK = '#1b1a2e';
/** Icon, tile colour and icon colour. Where a brand has no icon in the set, a plain symbol stands in. */
const brands: Record<string, [IconType, string, string?]> = {
  Java: [FaJava, '#c74634'], Python: [SiPython, '#3776ab'], JavaScript: [SiJavascript, '#f7df1e', DARK], SQL: [FaDatabase, '#4b5fc0'],
  'Spring Boot': [SiSpringboot, '#4f9130'], 'Spring Cloud': [SiSpring, '#4f9130'], 'Spring Security': [SiSpringsecurity, '#4f9130'], Hibernate: [SiHibernate, '#59666c'], FastAPI: [SiFastapi, '#00857a'],
  MySQL: [SiMysql, '#3f6b86'], PostgreSQL: [SiPostgresql, '#4169e1'], DynamoDB: [FaDatabase, '#4053d6'], Redis: [SiRedis, '#d03a2f'], Kafka: [SiApachekafka, '#2f2b38'],
  AWS: [FaAws, '#232f3e'], Docker: [SiDocker, '#1f7fd6'], Jenkins: [SiJenkins, '#c43a2b'], 'GitHub Actions': [SiGithubactions, '#2088ff'], Linux: [SiLinux, '#fcc624', DARK],
  PyTorch: [SiPytorch, '#dd4b28'], 'scikit-learn': [SiScikitlearn, '#f7931e', DARK], Pandas: [SiPandas, '#2a1a6b'], LangChain: [SiLangchain, '#1c3c3c'], 'Hugging Face': [SiHuggingface, '#ffd21e', DARK],
  'IntelliJ IDEA': [SiIntellijidea, '#23202e'], Postman: [SiPostman, '#e8562a'], Swagger: [SiSwagger, '#85ea2d', DARK], JUnit: [SiJunit5, '#23875f'], Liquibase: [SiLiquibase, '#2962ff'],
  Zoom: [SiZoom, '#0b5cff'], DocuSign: [FaFileSignature, '#4c00ff'], 'Vertex Tax': [FaReceipt, '#0a7a5c'], SurveySparrow: [FaChartSimple, '#0f8a94'],
  PayPal: [SiPaypal, '#003087'], Stripe: [SiStripe, '#635bff'], Okta: [SiOkta, '#1f4fd8'], 'Azure AD': [VscAzure, '#0078d4'], 'AI chatbots': [FaRobot, '#b32a74'],
};

/** A small app-style tile. It is decoration: put the name next to it or in a label. */
export function Brand({ name }: { name: string }) {
  const [Icon, tile, ink = '#fff'] = brands[name];
  return <span className="jr-brand" style={{ background: tile, color: ink }} aria-hidden="true"><Icon /></span>;
}
