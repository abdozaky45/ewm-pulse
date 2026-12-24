# Records in SAP's format

Every value here is invented. Only the names of the fields, their types and their order are SAP's, because
the API answers in this format, together with the codes that the primer explains. The pages of the SAP Help
Portal, for S/4HANA Cloud Public Edition, document them:

- [Warehouses and storage types](https://help.sap.com/docs/SAP_S4HANA_CLOUD/c46da892efa14cea8347e9b872199d6f/8da5908f1393472fa1577416147a8f61.html)
- [Storage bins](https://help.sap.com/docs/SAP_S4HANA_CLOUD/c46da892efa14cea8347e9b872199d6f/5786ed0ab7794615a4faa703d7602755.html)
- [Warehouse orders and tasks](https://help.sap.com/docs/SAP_S4HANA_CLOUD/c46da892efa14cea8347e9b872199d6f/5683fb4b34fa415b9c9a3401d1de3fab.html)
- [Physical stock](https://help.sap.com/docs/SAP_S4HANA_CLOUD/c46da892efa14cea8347e9b872199d6f/39edd13f47224035abd3d0263708dfb0.html)
- [Outbound delivery orders](https://help.sap.com/docs/SAP_S4HANA_CLOUD/c46da892efa14cea8347e9b872199d6f/b8a65ca52f4f4db59eeed8dd74876260.html)
- [Inbound deliveries](https://help.sap.com/docs/SAP_S4HANA_CLOUD/c46da892efa14cea8347e9b872199d6f/e11b177afd1445ce9b5ff7666088c7c5.html)

The mapper tests read them, and `sap-mock.contract.spec.ts` checks that the mock has the same fields and types.
Never add an answer of a real system or of the sandbox, nor a sample from SAP's documentation.
