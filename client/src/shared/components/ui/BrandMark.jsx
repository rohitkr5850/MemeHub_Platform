import { Laugh } from "lucide-react";

const BrandMark = ({ className = "", iconSize = 24 }) => (
  <span
    aria-hidden="true"
    className={`grid shrink-0 place-items-center bg-gradient-to-br from-primary-400 to-primary-600 text-white shadow-md shadow-primary-500/20 ${className}`}
  >
    <Laugh size={iconSize} strokeWidth={2.4} />
  </span>
);

export default BrandMark;
