import { Link } from "react-router-dom";
import PropTypes from "prop-types";
import { previewHref, usePreviewVersion } from "./design";

// Only carry the public design choice, never the rest of the query string.
export default function DesignLink({ to, ...props }) {
  const version = usePreviewVersion();
  return <Link {...props} to={previewHref(to, version)} />;
}

DesignLink.propTypes = { to: PropTypes.string.isRequired };
