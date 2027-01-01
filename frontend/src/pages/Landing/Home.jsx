import PropTypes from "prop-types";
import Doctors from "./Doctors";
import OriginalIntro from "./OriginalIntro";

export default function Home({ account, doctors }) {
  return <>
    <OriginalIntro account={account}>
      <Doctors items={doctors} home />
    </OriginalIntro>
  </>;
}

Home.propTypes = { account: PropTypes.object, doctors: PropTypes.array.isRequired };
