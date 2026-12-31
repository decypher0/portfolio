import { profileData } from '../api/data';
import Cutout from './Cutout';
import ThemeButton from './ThemeButton';
import { useTheme } from './theme';

export default function Landing() {
  const [theme, toggleTheme] = useTheme();
  return (
    <main className="jr jr-landing">
      <h1 className="jr-landing-name">{profileData.name}</h1>
      <p className="jr-landing-role">{profileData.title}</p>
      <ThemeButton theme={theme} toggle={toggleTheme} />
      <a className="jr-half jr-half-plain" href="#plain">
        <span className="jr-half-title">Plain view</span>
        <span className="jr-half-text">My story so far, in everyday words.</span>
        <span className="jr-btn">Start the story</span>
      </a>
      <a className="jr-half jr-half-tech" href="#tech">
        <span className="jr-half-title">Tech view</span>
        <span className="jr-half-text">My work as an API you can send requests to.</span>
        <span className="jr-btn">Open the API</span>
      </a>
      <Cutout still />
    </main>
  );
}
