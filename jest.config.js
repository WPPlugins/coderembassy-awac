const base = require( '@wordpress/scripts/config/jest-unit.config' );

module.exports = {
	...base,
	setupFilesAfterEnv: [ '<rootDir>/assets/admin/src/setupTests.js' ],
};
