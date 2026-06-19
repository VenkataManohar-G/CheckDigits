/*global QUnit*/

sap.ui.define([
	"checkdigits/controller/checkdigits.controller"
], function (Controller) {
	"use strict";

	QUnit.module("checkdigits Controller");

	QUnit.test("I should test the checkdigits controller", function (assert) {
		var oAppController = new Controller();
		oAppController.onInit();
		assert.ok(oAppController);
	});

});
