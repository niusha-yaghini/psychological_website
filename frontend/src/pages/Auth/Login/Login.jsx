import PropTypes from "prop-types";
import PhoneVerification from "../PhoneVerification/PhoneVerification";

function Login(props) {
  return <PhoneVerification {...props} mode="login" />;
}

if (import.meta.env.DEV) {
  Login.propTypes = {
    onDemoLogin: PropTypes.func,
  };
}

export default Login;
