(define-constant ERR-NOT-AUTHORIZED u100)
(define-constant ERR-INVALID-ITEM-ID u101)
(define-constant ERR-INVALID-HASH u102)
(define-constant ERR-INVALID-EVENT-TYPE u103)
(define-constant ERR-INVALID-TIMESTAMP u104)
(define-constant ERR-INVALID-OWNER u105)
(define-constant ERR-ITEM-ALREADY-EXISTS u106)
(define-constant ERR-ITEM-NOT-FOUND u107)
(define-constant ERR-INVALID-MATERIAL u108)
(define-constant ERR-INVALID-LOCATION u109)
(define-constant ERR-INVALID-QUANTITY u110)
(define-constant ERR-INVALID-STATUS u111)
(define-constant ERR-INVALID-RECYCLER u112)
(define-constant ERR-INVALID-PROCESSOR u113)
(define-constant ERR-INVALID-BUYER u114)
(define-constant ERR-INVALID-SELLER u115)
(define-constant ERR-INVALID-TRANSFER u116)
(define-constant ERR-INVALID-VERIFICATION u117)
(define-constant ERR-MAX-EVENTS-EXCEEDED u118)
(define-constant ERR-INVALID-DESCRIPTION u119)
(define-constant ERR-INVALID-CERTIFICATION u120)
(define-constant ERR-INVALID-EXPIRY u121)
(define-constant ERR-INVALID-WEIGHT u122)
(define-constant ERR-INVALID-VOLUME u123)
(define-constant ERR-INVALID-DIMENSIONS u124)
(define-constant ERR-INVALID-CONDITION u125)
(define-constant ERR-INVALID-ORIGIN u126)
(define-constant ERR-INVALID-DESTINATION u127)
(define-constant ERR-INVALID-TRANSPORT u128)
(define-constant ERR-INVALID-INSPECTION u129)
(define-constant ERR-INVALID-AUDIT u130)
(define-data-var next-item-id uint u0)
(define-data-var max-events-per-item uint u100)
(define-data-var authority-contract (optional principal) none)
(define-map items
  uint
  {
    initial-hash: (buff 32),
    material: (string-utf8 50),
    quantity: uint,
    status: (string-utf8 20),
    owner: principal,
    timestamp: uint,
    description: (string-utf8 200),
    certification: (optional (buff 32)),
    expiry: (optional uint),
    weight: (optional uint),
    volume: (optional uint),
    dimensions: (optional (string-utf8 50)),
    condition: (string-utf8 20),
    origin: (string-utf8 100)
  }
)
(define-map events
  { item-id: uint, event-index: uint }
  {
    event-type: (string-utf8 50),
    timestamp: uint,
    actor: principal,
    details: (string-utf8 200),
    hash: (buff 32),
    location: (string-utf8 100),
    recycler: (optional principal),
    processor: (optional principal),
    buyer: (optional principal),
    seller: (optional principal),
    destination: (optional (string-utf8 100)),
    transport: (optional (string-utf8 50)),
    inspection: (optional (buff 32)),
    audit: (optional (buff 32))
  }
)
(define-map item-event-count uint uint)
(define-map item-owners uint principal)
(define-read-only (get-item (id uint))
  (map-get? items id)
)
(define-read-only (get-event (item-id uint) (event-index uint))
  (map-get? events { item-id: item-id, event-index: event-index })
)
(define-read-only (get-event-count (id uint))
  (default-to u0 (map-get? item-event-count id))
)
(define-read-only (get-owner (id uint))
  (map-get? item-owners id)
)
(define-private (validate-hash (hash (buff 32)))
  (if (is-eq (len hash) u32)
      (ok true)
      (err ERR-INVALID-HASH))
)
(define-private (validate-material (material (string-utf8 50)))
  (if (and (> (len material) u0) (<= (len material) u50))
      (ok true)
      (err ERR-INVALID-MATERIAL))
)
(define-private (validate-quantity (quantity uint))
  (if (> quantity u0)
      (ok true)
      (err ERR-INVALID-QUANTITY))
)
(define-private (validate-status (status (string-utf8 20)))
  (if (or (is-eq status "collected") (is-eq status "processed") (is-eq status "sold") (is-eq status "recycled"))
      (ok true)
      (err ERR-INVALID-STATUS))
)
(define-private (validate-timestamp (ts uint))
  (if (>= ts block-height)
      (ok true)
      (err ERR-INVALID-TIMESTAMP))
)
(define-private (validate-description (desc (string-utf8 200)))
  (if (<= (len desc) u200)
      (ok true)
      (err ERR-INVALID-DESCRIPTION))
)
(define-private (validate-certification (cert (optional (buff 32))))
  (match cert c (if (is-eq (len c) u32) (ok true) (err ERR-INVALID-CERTIFICATION)) (ok true))
)
(define-private (validate-expiry (exp (optional uint)))
  (ok true)
)
(define-private (validate-weight (w (optional uint)))
  (ok true)
)
(define-private (validate-volume (v (optional uint)))
  (ok true)
)
(define-private (validate-dimensions (d (optional (string-utf8 50))))
  (match d dd (if (<= (len dd) u50) (ok true) (err ERR-INVALID-DIMENSIONS)) (ok true))
)
(define-private (validate-condition (cond (string-utf8 20)))
  (if (<= (len cond) u20)
      (ok true)
      (err ERR-INVALID-CONDITION))
)
(define-private (validate-origin (orig (string-utf8 100)))
  (if (<= (len orig) u100)
      (ok true)
      (err ERR-INVALID-ORIGIN))
)
(define-private (validate-event-type (etype (string-utf8 50)))
  (if (or (is-eq etype "collection") (is-eq etype "processing") (is-eq etype "transfer") (is-eq etype "sale") (is-eq etype "verification"))
      (ok true)
      (err ERR-INVALID-EVENT-TYPE))
)
(define-private (validate-location (loc (string-utf8 100)))
  (if (<= (len loc) u100)
      (ok true)
      (err ERR-INVALID-LOCATION))
)
(define-private (validate-details (det (string-utf8 200)))
  (if (<= (len det) u200)
      (ok true)
      (err ERR-INVALID-DESCRIPTION))
)
(define-private (validate-actor (act principal))
  (ok true)
)
(define-private (validate-recycler (rec (optional principal)))
  (ok true)
)
(define-private (validate-processor (proc (optional principal)))
  (ok true)
)
(define-private (validate-buyer (buy (optional principal)))
  (ok true)
)
(define-private (validate-seller (sell (optional principal)))
  (ok true)
)
(define-private (validate-destination (dest (optional (string-utf8 100))))
  (match dest dd (if (<= (len dd) u100) (ok true) (err ERR-INVALID-DESTINATION)) (ok true))
)
(define-private (validate-transport (trans (optional (string-utf8 50))))
  (match trans tt (if (<= (len tt) u50) (ok true) (err ERR-INVALID-TRANSPORT)) (ok true))
)
(define-private (validate-inspection (insp (optional (buff 32))))
  (match insp i (if (is-eq (len i) u32) (ok true) (err ERR-INVALID-INSPECTION)) (ok true))
)
(define-private (validate-audit (aud (optional (buff 32))))
  (match aud a (if (is-eq (len a) u32) (ok true) (err ERR-INVALID-AUDIT)) (ok true))
)
(define-public (set-authority-contract (contract-principal principal))
  (begin
    (asserts! (is-none (var-get authority-contract)) (err ERR-NOT-AUTHORIZED))
    (var-set authority-contract (some contract-principal))
    (ok true)
  )
)
(define-public (register-item
  (initial-hash (buff 32))
  (material (string-utf8 50))
  (quantity uint)
  (status (string-utf8 20))
  (description (string-utf8 200))
  (certification (optional (buff 32)))
  (expiry (optional uint))
  (weight (optional uint))
  (volume (optional uint))
  (dimensions (optional (string-utf8 50)))
  (condition (string-utf8 20))
  (origin (string-utf8 100))
)
  (let ((item-id (var-get next-item-id)))
    (try! (validate-hash initial-hash))
    (try! (validate-material material))
    (try! (validate-quantity quantity))
    (try! (validate-status status))
    (try! (validate-description description))
    (try! (validate-certification certification))
    (try! (validate-expiry expiry))
    (try! (validate-weight weight))
    (try! (validate-volume volume))
    (try! (validate-dimensions dimensions))
    (try! (validate-condition condition))
    (try! (validate-origin origin))
    (asserts! (is-none (map-get? items item-id)) (err ERR-ITEM-ALREADY-EXISTS))
    (map-set items item-id
      {
        initial-hash: initial-hash,
        material: material,
        quantity: quantity,
        status: status,
        owner: tx-sender,
        timestamp: block-height,
        description: description,
        certification: certification,
        expiry: expiry,
        weight: weight,
        volume: volume,
        dimensions: dimensions,
        condition: condition,
        origin: origin
      }
    )
    (map-set item-owners item-id tx-sender)
    (map-set item-event-count item-id u0)
    (var-set next-item-id (+ item-id u1))
    (print { event: "item-registered", id: item-id })
    (ok item-id)
  )
)
(define-public (append-event
  (item-id uint)
  (event-type (string-utf8 50))
  (details (string-utf8 200))
  (hash (buff 32))
  (location (string-utf8 100))
  (recycler (optional principal))
  (processor (optional principal))
  (buyer (optional principal))
  (seller (optional principal))
  (destination (optional (string-utf8 100)))
  (transport (optional (string-utf8 50)))
  (inspection (optional (buff 32)))
  (audit (optional (buff 32)))
)
  (let ((item (map-get? items item-id))
        (event-count (get-event-count item-id))
        (owner (get-owner item-id)))
    (match item i
      (begin
        (asserts! (is-eq owner tx-sender) (err ERR-NOT-AUTHORIZED))
        (try! (validate-event-type event-type))
        (try! (validate-details details))
        (try! (validate-hash hash))
        (try! (validate-location location))
        (try! (validate-recycler recycler))
        (try! (validate-processor processor))
        (try! (validate-buyer buyer))
        (try! (validate-seller seller))
        (try! (validate-destination destination))
        (try! (validate-transport transport))
        (try! (validate-inspection inspection))
        (try! (validate-audit audit))
        (asserts! (< event-count (var-get max-events-per-item)) (err ERR-MAX-EVENTS-EXCEEDED))
        (map-set events { item-id: item-id, event-index: event-count }
          {
            event-type: event-type,
            timestamp: block-height,
            actor: tx-sender,
            details: details,
            hash: hash,
            location: location,
            recycler: recycler,
            processor: processor,
            buyer: buyer,
            seller: seller,
            destination: destination,
            transport: transport,
            inspection: inspection,
            audit: audit
          }
        )
        (map-set item-event-count item-id (+ event-count u1))
        (if (is-eq event-type "transfer")
            (begin
              (match buyer b (map-set item-owners item-id b) (ok true))
              (map-set items item-id (merge i { owner: (unwrap! buyer (err ERR-INVALID-BUYER)) }))
            )
            (ok true)
        )
        (print { event: "event-appended", item-id: item-id, index: event-count })
        (ok event-count)
      )
      (err ERR-ITEM-NOT-FOUND)
    )
  )
)
(define-public (verify-provenance (item-id uint))
  (let ((item (get-item item-id)))
    (match item i
      (ok { initial-hash: (get initial-hash i), owner: (get owner i), timestamp: (get timestamp i) })
      (err ERR-ITEM-NOT-FOUND)
    )
  )
)