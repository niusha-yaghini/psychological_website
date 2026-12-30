import PropTypes from "prop-types";
import { toPersianDigits } from "../../utils/digits";
import styles from "./FilterTabs.module.css";

function FilterTabs({ label, options, value, onChange }) {
  return (
    <div className={styles.filters} role="group" aria-label={label}>
      {options.map(option => (
        <button key={option.id} type="button" aria-pressed={value === option.id}
          onClick={() => onChange(option.id)}>
          {option.label}
          <span>{toPersianDigits(option.count)}</span>
        </button>
      ))}
    </div>
  );
}

FilterTabs.propTypes = {
  label: PropTypes.string.isRequired,
  options: PropTypes.arrayOf(PropTypes.shape({
    id: PropTypes.string.isRequired,
    label: PropTypes.string.isRequired,
    count: PropTypes.number.isRequired,
  })).isRequired,
  value: PropTypes.string.isRequired,
  onChange: PropTypes.func.isRequired,
};

export default FilterTabs;
