import { config, library } from '@fortawesome/fontawesome-svg-core';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faBolt,
  faBars,
  faBell,
  faShield,
  faShieldHalved,
  faRotateRight,
  faBagShopping,
  faGift,
  faArrowsRotate,
  faArrowTrendUp,
  faReceipt,
  faArrowUpRightFromSquare,
  faCamera,
  faVideo,
  faMicrophone,
  faGear,
  faHandshake,
} from '@fortawesome/free-solid-svg-icons';
import { faBell as faBellRegular } from '@fortawesome/free-regular-svg-icons';

// CSS is imported explicitly in src/index.css via @fortawesome/fontawesome-svg-core/styles.css
config.autoAddCss = false;

library.add(
  faBolt,
  faBars,
  faBell,
  faBellRegular,
  faShield,
  faShieldHalved,
  faRotateRight,
  faBagShopping,
  faGift,
  faArrowsRotate,
  faArrowTrendUp,
  faReceipt,
  faArrowUpRightFromSquare,
  faCamera,
  faVideo,
  faMicrophone,
  faGear,
  faHandshake
);

export {
  FontAwesomeIcon,
  faBolt,
  faBars,
  faBell,
  faBellRegular,
  faShield,
  faShieldHalved,
  faRotateRight,
  faBagShopping,
  faGift,
  faArrowsRotate,
  faArrowTrendUp,
  faReceipt,
  faArrowUpRightFromSquare,
  faCamera,
  faVideo,
  faMicrophone,
  faGear,
  faHandshake,
};
