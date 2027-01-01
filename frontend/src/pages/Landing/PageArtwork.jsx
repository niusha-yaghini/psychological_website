import PropTypes from "prop-types";

const artwork = {
  doctors: "consultation",
  workshops: "group-session",
  podcasts: "listening",
};

export default function PageArtwork({ section }) {
  return <img src={"/images/Landing_Background/" + artwork[section] + ".webp"} alt="" />;
}

PageArtwork.propTypes = { section: PropTypes.oneOf(Object.keys(artwork)).isRequired };
