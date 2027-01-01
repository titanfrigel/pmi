/** The shape of the document is a contract, which this layer does not depend on. */
export type DestinationStore<Document> = {
  /** Every destination, sorted by id. */
  list(): Promise<Document[]>;
};
