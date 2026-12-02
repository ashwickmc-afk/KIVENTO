// Deliberately broken imports for Guardian self-validation
// Guardian MUST detect this

import { calculateTotal } from './non-existent-module.js';
import { processPayment } from '../missing/payment.js';
require('./also-missing.js');
const utils = require('./utils-that-dont-exist.js');