import Reveal from '../Reveal.jsx';
import SmartImage from '../SmartImage.jsx';

export default function Family({ blocks, intro }) {
  if (!blocks.length) return null;
  return (
    <section id="familia" className="section section--stone family">
      <div className="wrap">
        <Reveal className="head head--split">
          <h2 className="title">Um espaço para toda a família</h2>
          {intro && <p>{intro}</p>}
        </Reveal>
        <div className="family__grid">
          {blocks.map((block) => (
            <Reveal as="article" key={block.id} className="activity">
              <SmartImage src={block.image} alt={block.imageAlt || block.title} />
              <div className="activity__text">
                <h3 className="title title--sm">{block.title}</h3>
                {block.text && <p>{block.text}</p>}
                {block.items.length > 0 && (
                  <ul>
                    {block.items.map((item, i) => <li key={`${i}-${item}`}>{item}</li>)}
                  </ul>
                )}
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
