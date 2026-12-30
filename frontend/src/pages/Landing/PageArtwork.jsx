import PropTypes from "prop-types";
import CartoonBird from "./CartoonBird";
import Kook from "./Kook";
import { useDesign } from "./design";

const artwork = {
  home: { cartoon: "listen", swallow: "flight" },
  treatment: { image: "consultation", cartoon: "talk", swallow: "reflect" },
  doctors: { image: "consultation", cartoon: "talk", swallow: "talk" },
  workshops: { image: "group-session", cartoon: "read", swallow: "land" },
  podcasts: { image: "listening", cartoon: "listen", swallow: "sing" },
};

export default function PageArtwork({ section }) {
  const version = useDesign();
  const scene = artwork[section];
  if (version === "04") return <Kook pose={scene.swallow} />;
  if (version === "03") return <CartoonBird pose={scene.cartoon} />;
  return scene.image && <img src={"/images/Landing_Background/" + scene.image + ".webp"}
    loading={section === "treatment" ? "lazy" : "eager"} alt="" />;
}

PageArtwork.propTypes = { section: PropTypes.oneOf(Object.keys(artwork)).isRequired };
