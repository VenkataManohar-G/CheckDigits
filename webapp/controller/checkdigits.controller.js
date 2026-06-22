sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/m/Token",
    "sap/ui/core/library",
    "sap/ui/export/library",
    "sap/ui/export/Spreadsheet",
    "sap/m/Dialog",
    "sap/m/library",
    "sap/m/Button",
    "sap/m/Text",
    "sap/ui/model/Sorter",
    "sap/ui/model/Filter",
    "sap/m/SearchField",
    "sap/ui/table/Column",
    "sap/m/Column",
    "sap/m/Label",
    "sap/ui/model/type/String",
    "sap/ui/comp/library",
    "sap/ui/model/FilterOperator",
    "sap/ui/core/Fragment",
    "sap/ui/core/message/Message",
    "sap/m/MessageBox"
], (Controller, Token, coreLibrary, exportLibrary, Spreadsheet, Dialog, mobileLibrary, Button, Text, Sorter, Filter,
    SearchField, UIColumn, MColumn, Label, TypeString, compLibrary, FilterOperator, Fragment, Message, MessageBox) => {
    "use strict";
    var addDefaultEntries = [];
    var aLabelName = [];
    var addEntriesLength = 0;
    var oAddEntryModel = new sap.ui.model.json.JSONModel(), oprinterModel = new sap.ui.model.json.JSONModel();
    var i = 0, oMatInput, oExecuteBusyModel, oMessageLog = [];
    var ValueState = coreLibrary.ValueState;
    var sUrl, sToken;
    return Controller.extend("checkdigits.controller.checkdigits", {
        formatStatus: function (oValue) {
            if (oValue == 'S') {
                return 'Success';
            } else {
                return 'Error'
            }
        },
        onInit : async function() {
            var that = this,
            oModel = this.getOwnerComponent().getModel();
            addDefaultEntries = [];
            aLabelName = [];
            oAddEntryModel.setData(addDefaultEntries);
            that.getView().setModel(oAddEntryModel, "Entries");
            oAddEntryModel.refresh(true);

            aLabelName = await this._getCheckdigit(oModel);
            console.log(aLabelName);
        },
        onreset: function (){
            this.getView().byId('id_mat').setValue("");
            this.getView().byId('id_printer').setValue("");
            this.getView().byId('id_id_quantity_val').setValue("");

        },
        /*Printer VH*/
        _getprinters: function (oModel, oFilter) {
            return new Promise((resolve, reject) => {
                oModel.read("/Printers", {
                    filters: oFilter,
                    urlParameters: { "$top": 500 },
                    success: function (oData) {
                        var aPrinters = oData.results;
                        if (aPrinters.length > 0) {
                            resolve(aPrinters);
                        } else {
                            resolve('404');
                        }
                    },
                    error: function (oError) {
                        reject(oError);
                    }
                });
            });
        },
        onPrinterVH: async function (oEvent) {
            var sInputValue = oEvent.getSource().getValue(),
                oView = this.getView(),
                oPlantfilter,
                oModel = this.getView().getModel(),
                that = this;
            let oPrinters = await that._getprinters(oModel);
            if (oPrinters) {
                oprinterModel.setData(oPrinters);
                oprinterModel.refresh();
                that.getView().setModel(oprinterModel, "Printers");
            } else {
                oprinterModel.setData(oPrinters);
                oprinterModel.refresh();
                that.getView().setModel(oprinterModel, "Printers");
            }
            if (!this._pValueHelpDialogPrinter) {
                this._pValueHelpDialogPrinter = Fragment.load({
                    id: oView.getId(),
                    name: "checkdigits.view.PrinterVH",
                    controller: this
                }).then(function (oDialog) {
                    oView.addDependent(oDialog);
                    return oDialog;
                });
            }
            this._pValueHelpDialogPrinter.then(function (oDialog) {
                // Create a filter for the binding
                if (sInputValue) {
                    oDialog.open(sInputValue);
                } else {
                    oDialog.open();
                }
            });

        },
        onValueHelpprinterSearch: async function (oEvent) {
            var oFilter = [], oPrinterfilter,
                oModel = this.getView().getModel(),
                sValue = oEvent.getParameter("value"),
                that = this;
            if (sValue) {
                oPrinterfilter = new sap.ui.model.Filter("Printer", sap.ui.model.FilterOperator.Contains, sValue);
                oFilter.push(oPrinterfilter);
            }
            let oPrinter = await that._getprinters(oModel, oFilter);
            if (oPrinter) {
                oprinterModel.setData(oPrinter);
                oprinterModel.refresh();
                that.getView().setModel(oprinterModel, "Printers");
            } else {
                oprinterModel.setData(oPrinter);
                oprinterModel.refresh();
                that.getView().setModel(oprinterModel, "Printers");
            }

        },
        onValueHelpprinterClose: function (oEvent) {
            var oSelectedItem = oEvent.getParameter("selectedItem");
            var sPrinter = this.getView().byId('id_printer');
            if (oSelectedItem) {
                var oValue = oSelectedItem.getTitle();
                sPrinter.setValue(oValue);

            }
        },
        onPrinterChanges: async function (oEvent) {
            var that = this,
                oFilter = [],
                oPrinterfilter,
                oValidatedPrinter = oEvent.getSource(),
                sSelectedKey = oEvent.getParameter("newValue"),
                oModel = this.getView().getModel();
            if (sSelectedKey) {
                oPrinterfilter = new sap.ui.model.Filter("Printer", sap.ui.model.FilterOperator.EQ, sSelectedKey);
                oFilter.push(oPrinterfilter);
                let aPrinters = await that._getprinters(oModel, oFilter);
                if (aPrinters === '404') {
                    oValidatedPrinter.setValueState(ValueState.Error);
                    oValidatedPrinter.setValueStateText("Please enter a valid Printer!");
                    this.getView().byId('id_execute').setEnabled(false);
                } else {
                    oValidatedPrinter.setValueState(ValueState.None);
                    this.getView().byId('id_execute').setEnabled(true);
                }
            } else {
                oValidatedPrinter.setValueState(ValueState.None);
                this.getView().byId('id_execute').setEnabled(true);
            }

        },
        onExecute: async function () {
            var oTextField = this.getView().byId('id_mat');
            var oTextField1 = this.getView().byId('id_mat1');
            var oTextField2 = this.getView().byId('id_mat2');
            var oPrinter = this.getView().byId('id_printer');
            var oQuantity = this.getView().byId('id_id_quantity_val');
            oMessageLog = [];
            if (!oTextField.getValue() || !oPrinter.getValue() || !oQuantity.getValue()) {
                if (!oTextField.getValue()) {
                    oTextField.setValueState(ValueState.Error);
                    oTextField.setValueStateText("Please enter Text Field!");
                } else {
                    oTextField.setValueState(ValueState.None);
                    oTextField.setValueStateText("");
                }
                if (!oPrinter.getValue()) {
                    oPrinter.setValueState(ValueState.Error);
                    oPrinter.setValueStateText("Please enter Printer!");
                } else {
                    oPrinter.setValueState(ValueState.None);
                    oPrinter.setValueStateText("");
                }
                if (!oQuantity.getValue()) {
                    oQuantity.setValueState(ValueState.Error);
                    oQuantity.setValueStateText("Please enter Quantity");
                } else {
                    oQuantity.setValueState(ValueState.None);
                    oQuantity.setValueStateText("");
                }
            } else {
                oTextField.setValueState(ValueState.None);
                oTextField.setValueStateText("");
                oPrinter.setValueState(ValueState.None);
                oPrinter.setValueStateText("");
                oQuantity.setValueState(ValueState.None);
                oQuantity.setValueStateText("");
                var oConfigDataModel = this.getOwnerComponent().getModel('configurationModel');
                var oConfigData = oConfigDataModel.getData().items;
                var oFieldDataModel = this.getOwnerComponent().getModel('fieldMappingModel');
                var oFieldData = oFieldDataModel.getData().items;
                try {
                    if (oConfigData.length > 0) {
                        let urldetails = oConfigData.filter(function (item) {
                            return item.fieldname === 'URL';
                        });
                        if (urldetails.length > 0) {
                            sUrl = urldetails[0].value;
                        }
                        let tokendetails = oConfigData.filter(function (item) {
                            return item.fieldname === 'TOKEN';
                        });
                        if (tokendetails.length > 0) {
                            sToken = tokendetails[0].value;
                        }
                    }
                } catch (error) {
                    sToken = '';
                    sUrl = '';
                }
                if (sToken && sUrl) {
                    oExecuteBusyModel = new sap.m.BusyDialog({
                        title: "Print labels",
                        text: "Please wait....."
                    });
                    oExecuteBusyModel.open();
                    var oLoftware = {};
                    oLoftware.Variables = [];
                    oLoftware.FileVersion = "";
                    oLoftware.PrinterSettings = "";
                    var Variables = {};
                    Variables.Printer = oPrinter.getValue();
                    Variables.FilePath = aLabelName[0].label_name;
                    Variables.Quantity = oQuantity.getValue();
                    var loftwaretext;
                    var loftwaretext1;
                    var loftwaretext2;
                    try {
                        let loftwaretextfield = oFieldData.filter(function (item) {
                            return item.sapfield === 'userText';
                        });
                        loftwaretext = loftwaretextfield[0].loftwarefield;
                    } catch (error) {
                        loftwaretext = '';
                    }
                    try {
                        let loftwaretextfield = oFieldData.filter(function (item) {
                            return item.sapfield === 'userText2';
                        });
                        loftwaretext1 = loftwaretextfield[0].loftwarefield;
                    } catch (error) {
                        loftwaretext1 = '';
                    }
                    try {
                        let loftwaretextfield = oFieldData.filter(function (item) {
                            return item.sapfield === 'userText3';
                        });
                        loftwaretext2 = loftwaretextfield[0].loftwarefield;
                    } catch (error) {
                        loftwaretext2 = '';
                    }
                    if (loftwaretext) { Variables[loftwaretext] = oTextField.getValue(); }
                    if (loftwaretext1 && oTextField1.getValue()) { Variables[loftwaretext1] = oTextField1.getValue(); }
                    if (loftwaretext2 && oTextField2.getValue()) { Variables[loftwaretext2] = oTextField2.getValue(); }
                    oLoftware.Variables.push(Variables);
                    if (oLoftware.Variables.length > 0) {
                        var oLoftwareJson = JSON.stringify(oLoftware);
                        try {
                            let oResult = await this._sendchecklabels(sUrl, oLoftwareJson);
                            if (oResult) {
                                var that = this;
                                var addDefaultEntry = {};
                                i = i + 1;
                                addDefaultEntry.Id = i;
                                addDefaultEntry.text = oTextField.getValue();
                                addDefaultEntry.text1 = oTextField1.getValue();
                                addDefaultEntry.text2 = oTextField2.getValue();
                                addDefaultEntry.printer = oPrinter.getValue();
                                addDefaultEntry.quantity = oQuantity.getValue();
                                addDefaultEntry.message = oMessageLog[0].Message;
                                addDefaultEntry.status = oMessageLog[0].Status;
                                addDefaultEntries.push(addDefaultEntry);
                                oAddEntryModel.setData(addDefaultEntries);
                                that.getView().setModel(oAddEntryModel, "Entries");
                                oAddEntryModel.refresh(true);
                                oExecuteBusyModel.close();
                            }
                        } catch (error) {
                            var that = this;
                            var addDefaultEntry = {};
                            i = i + 1;
                            addDefaultEntry.Id = i;
                            addDefaultEntry.text = oTextField.getValue();
                            addDefaultEntry.text1 = oTextField1.getValue();
                            addDefaultEntry.text2 = oTextField2.getValue();
                            addDefaultEntry.printer = oPrinter.getValue();
                            addDefaultEntry.quantity = oQuantity.getValue();
                            addDefaultEntry.message = oMessageLog[0].Message;
                            addDefaultEntry.status = oMessageLog[0].Status;
                            addDefaultEntries.push(addDefaultEntry);
                            oAddEntryModel.setData(addDefaultEntries);
                            that.getView().setModel(oAddEntryModel, "Entries");
                            oAddEntryModel.refresh(true);
                            oExecuteBusyModel.close();
                        }


                    }

                } else {
                    MessageBox.warning("Loftware Configuration not maintained");
                }

            }
        },
        _sendchecklabels: async function (sUrl, oLoftwareJson) {
            return new Promise((resolve, reject) => {
                $.ajax({
                    type: "POST",
                    url: sUrl,
                    dataType: "json",
                    contentType: "application/json",
                    data: oLoftwareJson,
                    crossDomain: true,
                    headers: {
                        "Ocp-Apim-Subscription-Key": sToken
                    },
                    success: function (response) {
                        resolve('201');
                        if (response) {
                            var sResponse = response.Response;
                        }
                        oMessageLog.push({ Message: sResponse, Status: 'S' });
                    },
                    error: function (xhr, textStatus, errorThrown) {
                        reject('404');
                        try {
                            var message = JSON.parse(xhr.responseText);
                            var sMessage = message.Message;
                        } catch (error) {
                            var message = xhr.responseText;
                            var sMessage = message
                        }

                        if (sMessage) {
                            var aMessage = sMessage;
                        }
                        oMessageLog.push({ Message: aMessage, Status: 'E' });
                    }
                });
            })
        },
        _getCheckdigit: async function (oModel) {
            return new Promise((resolve, reject) => {
                oModel.read("/LabelName", {
                    urlParameters: { "$top": 2000 },
                    success: function (oData) {
                        var aLabelData = oData.results;
                        if (aLabelData.length > 0) {
                            resolve(aLabelData);
                        } else {
                            resolve("404");
                        }
                    },
                    error: function (oError) {
                        reject(oError);
                    }
                });
            });
        },
        onReprocess : async function (oEvent) {
            oMessageLog = [];
            var getTable = oEvent.getSource().getParent();
            var getCells = getTable.getCells();
            var oId = getCells[0].getText();
            var oText = getCells[1].getText();
            var oText1 = getCells[2].getText();
            var oText2 = getCells[3].getText();  
            var oPrinter = getCells[4].getText();
            var oQuantity = getCells[5].getText();
            var omessage = getCells[6].getText();
            var oFieldDataModel = this.getOwnerComponent().getModel('fieldMappingModel');
            var oFieldData = oFieldDataModel.getData().items;
            if (sToken && sUrl) {
                oExecuteBusyModel = new sap.m.BusyDialog({
                    title: "Print labels",
                    text: "Please wait....."
                });
                oExecuteBusyModel.open();
                var oLoftware = {};
                oLoftware.Variables = [];
                oLoftware.FileVersion = "";
                oLoftware.PrinterSettings = "";
                var Variables = {};
                Variables.Printer = oPrinter;
                Variables.FilePath = aLabelName[0].label_name;
                Variables.Quantity = oQuantity;
                var loftwaretext;
                var loftwaretext1;
                var loftwaretext2;
                try {
                    let loftwaretextfield = oFieldData.filter(function (item) {
                        return item.sapfield === 'userText';
                    });
                    loftwaretext = loftwaretextfield[0].loftwarefield;
                } catch (error) {
                    loftwaretext = '';
                }
                try {
                    let loftwaretextfield = oFieldData.filter(function (item) {
                        return item.sapfield === 'userText2';
                    });
                    loftwaretext1 = loftwaretextfield[0].loftwarefield;
                } catch (error) {
                    loftwaretext1 = '';
                }
                try {
                    let loftwaretextfield = oFieldData.filter(function (item) {
                        return item.sapfield === 'userText3';
                    });
                    loftwaretext2 = loftwaretextfield[0].loftwarefield;
                } catch (error) {
                    loftwaretext2 = '';
                }
                if (loftwaretext) { Variables[loftwaretext] = oText; }
                if (loftwaretext1 && oText1) { Variables[loftwaretext1] = oText1; }
                if (loftwaretext2 && oText2) { Variables[loftwaretext2] = oText2; }
                oLoftware.Variables.push(Variables);
                if (oLoftware.Variables.length > 0) {
                    var oLoftwareJson = JSON.stringify(oLoftware);
                    try {
                        let oResult = await this._sendchecklabels(sUrl, oLoftwareJson);
                        if (oResult) {
                            var oModel = this.getView().getModel("Entries");
                            var oData = oModel.getData();
                            for (var i = 0; i < oData.length; i++) {
                                let errorFound = oData.filter(Entry => Entry.Id == oId)
                                if (errorFound.length > 0) {
                                    oData[i].status = oMessageLog[0].Status;
                                    oData[i].message = oMessageLog[0].Message;
                                }
                                else {
                                    oData[i].status = '';
                                    oData[i].message = '';
                                }
                            }
                            oModel.refresh();
                            oExecuteBusyModel.close();
                        }
                    } catch (error) {
                        var oModel = this.getView().getModel("Entries");
                        var oData = oModel.getData();
                        for (var i = 0; i < oData.length; i++) {
                            let errorFound = oData.filter(Entry => Entry.Id == oId)
                            if (errorFound[0].Id === oData[i].Id) {
                                oData[i].status = oMessageLog[0].Status;
                                oData[i].message = oMessageLog[0].Message;
                            }
                        }
                        oModel.refresh();
                        oExecuteBusyModel.close();
                    }


                }

            } else {
                MessageBox.warning("Loftware Configuration not maintained");
            }
        }
    });
});