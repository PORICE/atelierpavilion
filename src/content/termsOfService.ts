export type TermsBlock =
  | { kind: 'paragraph'; text: string }
  | { kind: 'list'; items: string[] }
  | { kind: 'definitions'; items: { term: string; text: string }[] }
  | { kind: 'feeFormula' }
  | { kind: 'feeConfig' }
  | { kind: 'plans' }
  | { kind: 'providerNote' }
  | { kind: 'note'; text: string };

export interface TermsSection {
  id: string;
  number: string;
  title: string;
  blocks: TermsBlock[];
}

export const TERMS_METADATA = [
  { term: 'Document type', value: 'Terms of Service' },
  { term: 'Platform', value: 'Atelier Pavilion' },
  { term: 'Jurisdiction', value: 'Republic of Kenya' },
  { term: 'Effective date', value: '[INSERT EFFECTIVE DATE]' },
  { term: 'Last updated', value: '[INSERT DATE]' },
  { term: 'Platform operator', value: '[INSERT REGISTERED COMPANY NAME]' },
  { term: 'Company registration number', value: '[INSERT NUMBER]' },
  { term: 'Registered address', value: '[INSERT REGISTERED ADDRESS]' },
  { term: 'Official email', value: '[INSERT LEGAL/GENERAL CONTACT EMAIL]' },
  { term: 'Website', value: '[INSERT OFFICIAL WEBSITE]' },
] as const;

export const TERMS_NAV = [
  { id: 'terms-introduction', label: 'Scope' },
  { id: 'terms-eligibility', label: 'Accounts' },
  { id: 'terms-listings', label: 'Listings' },
  { id: 'terms-rfq-system', label: 'RFQs' },
  { id: 'terms-rfq-fees', label: 'Fees' },
  { id: 'terms-subscriptions', label: 'Plans' },
  { id: 'terms-payment-processing', label: 'Payments' },
  { id: 'terms-prohibited', label: 'Conduct' },
  { id: 'terms-contact-information', label: 'Contact' },
] as const;

export const TERMS_SECTIONS: TermsSection[] = [
  {
    id: 'terms-introduction',
    number: '1',
    title: 'INTRODUCTION',
    blocks: [
      { kind: 'paragraph', text: 'Welcome to Atelier Pavilion.' },
      {
        kind: 'paragraph',
        text: 'Atelier Pavilion is a digital event equipment rental marketplace designed to connect individuals, businesses, organisations, event planners, corporate entities and other customers with independent suppliers offering event-related rental products and services.',
      },
      {
        kind: 'paragraph',
        text: 'The platform facilitates the discovery of rental equipment, supplier businesses, event-related products, commercial opportunities, booking requests, quotations, communications and other marketplace interactions.',
      },
      {
        kind: 'paragraph',
        text: 'Atelier Pavilion aims to make the event rental industry more accessible, organised, transparent and efficient.',
      },
      {
        kind: 'paragraph',
        text: 'These Terms of Service establish the rules governing access to and use of Atelier Pavilion.',
      },
      {
        kind: 'paragraph',
        text: 'By accessing, registering for, browsing, purchasing a subscription to or otherwise using the platform, you acknowledge that you have read and understood these Terms and agree to be bound by the provisions applicable to your use.',
      },
      { kind: 'paragraph', text: 'If you do not agree to these Terms, you must discontinue use of the platform.' },
      { kind: 'paragraph', text: 'These Terms apply to all platform users, including:' },
      {
        kind: 'list',
        items: [
          'Customers.',
          'Individual rental suppliers.',
          'Registered rental businesses.',
          'Corporate suppliers.',
          'Event planners.',
          'Organisations.',
          'Business representatives.',
          'Visitors.',
          'Other authorised platform users.',
        ],
      },
      {
        kind: 'paragraph',
        text: 'Additional agreements may apply to particular services, transactions or commercial relationships.',
      },
      {
        kind: 'paragraph',
        text: 'Where an additional agreement applies, it must be read together with these Terms. In the event of an inconsistency, the specific agreement will govern the subject matter it expressly addresses, subject to applicable law.',
      },
    ],
  },
  {
    id: 'terms-definitions',
    number: '2',
    title: 'DEFINITIONS AND INTERPRETATION',
    blocks: [
      { kind: 'paragraph', text: 'For the purposes of these Terms:' },
      {
        kind: 'definitions',
        items: [
          {
            term: '"Atelier Pavilion", "Platform", "we", "us" or "our"',
            text: 'refers to the company operating the Atelier Pavilion website, application, marketplace and associated digital services.',
          },
          {
            term: '"User"',
            text: 'means any person or entity accessing or using Atelier Pavilion.',
          },
          {
            term: '"Customer"',
            text: 'means an individual, company, organisation or other entity seeking to rent equipment, obtain quotations or engage suppliers through the platform.',
          },
          {
            term: '"Supplier"',
            text: 'means an individual, business, company or organisation offering event equipment, rental products or related services through Atelier Pavilion.',
          },
          {
            term: '"Marketplace"',
            text: 'means the digital environment in which customers discover suppliers, suppliers publish listings and the parties interact.',
          },
          {
            term: '"Listing"',
            text: 'means a supplier-created description of equipment, products, rental availability, pricing, images, specifications or related services.',
          },
          {
            term: '"Booking"',
            text: 'means a request, reservation or confirmed arrangement for the rental of equipment or services.',
          },
          {
            term: '"RFQ"',
            text: 'means a Request for Quotation submitted by a customer describing a project, event, equipment requirement, budget, date, location or other commercial need.',
          },
          {
            term: '"RFQ Unlocking Fee"',
            text: 'means the amount charged to an eligible supplier to access protected details of a customer RFQ.',
          },
          {
            term: '"Subscription"',
            text: 'means a paid or free supplier account package granting access to specified platform functionality.',
          },
          {
            term: '"Platform Content"',
            text: 'means text, graphics, photographs, logos, videos, software, designs, interfaces, data structures and other content belonging to or licensed to Atelier Pavilion.',
          },
          {
            term: '"User Content"',
            text: 'means content uploaded, submitted or published by users.',
          },
          {
            term: '"Personal Data"',
            text: 'has the meaning assigned under applicable data protection legislation.',
          },
          {
            term: '"Transaction"',
            text: 'means a payment, booking, subscription purchase, RFQ unlock or other commercial activity facilitated through the platform.',
          },
          {
            term: '"Business Day"',
            text: 'means a day other than a Saturday, Sunday or public holiday in Kenya, unless otherwise specified.',
          },
        ],
      },
    ],
  },
  {
    id: 'terms-role',
    number: '3',
    title: 'NATURE AND ROLE OF ATELIER PAVILION',
    blocks: [
      { kind: 'paragraph', text: '3.1 Atelier Pavilion operates a digital marketplace intended to connect customers with independent suppliers.' },
      {
        kind: 'paragraph',
        text: '3.2 Unless expressly stated otherwise in a particular service arrangement, Atelier Pavilion does not own, manufacture, maintain, store or directly supply the rental equipment displayed by independent suppliers.',
      },
      {
        kind: 'paragraph',
        text: '3.3 Suppliers are responsible for the products, equipment, services, pricing, availability, descriptions and commercial offers they publish.',
      },
      {
        kind: 'paragraph',
        text: '3.4 Customers are responsible for evaluating supplier offers and deciding whether to proceed with a booking or commercial arrangement.',
      },
      { kind: 'paragraph', text: '3.5 Atelier Pavilion provides digital infrastructure and tools that may include:' },
      {
        kind: 'list',
        items: [
          'Supplier registration.',
          'Business profiles.',
          'Product and equipment listings.',
          'Search and discovery.',
          'Booking requests.',
          'RFQ submission.',
          'RFQ distribution.',
          'Paid RFQ unlocking.',
          'Supplier subscriptions.',
          'Customer-supplier communication.',
          'Payment facilitation where supported.',
          'Reviews and ratings.',
          'Customer support.',
          'Marketplace moderation.',
          'Business analytics.',
        ],
      },
      {
        kind: 'paragraph',
        text: '3.6 The platform does not guarantee that a customer will receive a quotation, that a supplier will accept a booking, or that a commercial opportunity will result in a successful contract.',
      },
      {
        kind: 'paragraph',
        text: '3.7 Atelier Pavilion may introduce additional functionality, integrations and services as the platform develops.',
      },
      {
        kind: 'paragraph',
        text: '3.8 Nothing in these Terms prevents Atelier Pavilion from acting as a contracting party where a particular service is expressly offered by Atelier Pavilion itself.',
      },
    ],
  },
  {
    id: 'terms-eligibility',
    number: '4',
    title: 'ELIGIBILITY AND ACCOUNT REGISTRATION',
    blocks: [
      { kind: 'paragraph', text: '4.1 Users must provide accurate, current and complete registration information.' },
      { kind: 'paragraph', text: '4.2 Users must be legally capable of entering into binding agreements.' },
      {
        kind: 'paragraph',
        text: '4.3 Persons acting on behalf of companies or organisations confirm that they have the authority to represent those entities.',
      },
      {
        kind: 'paragraph',
        text: '4.4 A person registering a business account must have authority to create and operate that account.',
      },
      {
        kind: 'paragraph',
        text: '4.5 Users must not create accounts using false identities, misleading business names or information belonging to another person without authorisation.',
      },
      { kind: 'paragraph', text: '4.6 Users must maintain accurate email addresses and telephone numbers.' },
      { kind: 'paragraph', text: '4.7 Users must update account information when material changes occur.' },
      {
        kind: 'paragraph',
        text: '4.8 Atelier Pavilion may request additional information where reasonably necessary for account verification, security, fraud prevention, compliance or service delivery.',
      },
      {
        kind: 'paragraph',
        text: '4.9 Account verification does not constitute a guarantee of the user\'s financial standing, professional competence or future conduct.',
      },
      {
        kind: 'paragraph',
        text: '4.10 Users must not impersonate other people, companies or organisations.',
      },
    ],
  },
  {
    id: 'terms-security',
    number: '5',
    title: 'ACCOUNT SECURITY',
    blocks: [
      {
        kind: 'paragraph',
        text: '5.1 Users are responsible for maintaining the confidentiality of their login credentials.',
      },
      {
        kind: 'paragraph',
        text: '5.2 Users must not share their passwords or authentication codes with unauthorised persons.',
      },
      {
        kind: 'paragraph',
        text: '5.3 Users must notify Atelier Pavilion promptly if they suspect unauthorised access.',
      },
      {
        kind: 'paragraph',
        text: '5.4 Atelier Pavilion may introduce additional security measures, including:',
      },
      {
        kind: 'list',
        items: [
          'Multi-factor authentication.',
          'Email verification.',
          'Telephone verification.',
          'Device verification.',
          'Suspicious-login detection.',
          'Account recovery procedures.',
          'Business verification.',
          'Administrative review.',
        ],
      },
      { kind: 'paragraph', text: '5.5 Users must not attempt to bypass security controls.' },
      {
        kind: 'paragraph',
        text: '5.6 Atelier Pavilion may temporarily restrict an account where there are reasonable grounds to suspect unauthorised access or security compromise.',
      },
      {
        kind: 'paragraph',
        text: '5.7 Users remain responsible for activity carried out through their accounts where such responsibility arises from their failure to take reasonable account-security precautions, subject to applicable law.',
      },
    ],
  },
  {
    id: 'terms-customer',
    number: '6',
    title: 'CUSTOMER RESPONSIBILITIES',
    blocks: [
      { kind: 'paragraph', text: 'Customers agree to:' },
      {
        kind: 'list',
        items: [
          '6.1 Provide genuine rental requirements.',
          '6.2 Provide accurate event dates and locations.',
          '6.3 Provide reasonable descriptions of required equipment.',
          '6.4 Provide accurate quantities and specifications.',
          '6.5 Provide truthful budget estimates where requested.',
          '6.6 Communicate respectfully with suppliers.',
          '6.7 Honour confirmed booking commitments.',
          '6.8 Pay agreed rental charges in accordance with the applicable booking arrangement.',
          '6.9 Avoid submitting fraudulent, misleading or duplicate RFQs.',
          '6.10 Avoid using the platform to harass suppliers or obtain information under false pretences.',
          '6.11 Provide reasonable access and coordination information necessary for equipment delivery and collection.',
          '6.12 Inspect equipment within the agreed inspection period where an inspection arrangement has been agreed.',
          '6.13 Report damaged, missing, incorrect or materially misrepresented equipment promptly.',
          '6.14 Avoid making false reviews or deliberately misleading complaints.',
        ],
      },
    ],
  },
  {
    id: 'terms-supplier',
    number: '7',
    title: 'SUPPLIER RESPONSIBILITIES',
    blocks: [
      {
        kind: 'paragraph',
        text: 'Suppliers are independent businesses or individuals operating through Atelier Pavilion.',
      },
      { kind: 'paragraph', text: 'Every supplier must:' },
      {
        kind: 'list',
        items: [
          '7.1 Provide accurate business information.',
          '7.2 Maintain truthful listings.',
          '7.3 Publish genuine photographs or images they are authorised to use.',
          '7.4 Provide accurate descriptions and specifications.',
          '7.5 Maintain reasonable pricing transparency.',
          '7.6 Clearly communicate rental periods.',
          '7.7 Clearly communicate delivery, collection and installation charges.',
          '7.8 Maintain accurate availability information.',
          '7.9 Respond to legitimate customer inquiries within a reasonable time.',
          '7.10 Honour confirmed bookings.',
          '7.11 Provide equipment in the condition represented in the listing.',
          '7.12 Disclose relevant damage, limitations or defects.',
          '7.13 Maintain appropriate equipment maintenance and safety practices.',
          '7.14 Obtain any licences, permits, insurance or authorisations required for their business activities.',
          '7.15 Avoid misleading advertising.',
          '7.16 Avoid creating duplicate listings intended to manipulate marketplace visibility.',
          '7.17 Avoid submitting false reviews.',
          '7.18 Treat customers professionally.',
          '7.19 Maintain appropriate business and transaction records.',
          '7.20 Comply with applicable Kenyan laws and regulations.',
          '7.21 Respect intellectual property rights.',
          '7.22 Cooperate with legitimate platform investigations.',
          '7.23 Avoid using customer information for unrelated or unauthorised commercial purposes.',
          '7.24 Avoid attempting to manipulate RFQ distribution or marketplace ranking.',
          '7.25 Avoid creating fake customer accounts to unlock, influence or manipulate commercial opportunities.',
        ],
      },
    ],
  },
  {
    id: 'terms-listings',
    number: '8',
    title: 'MARKETPLACE LISTINGS',
    blocks: [
      { kind: 'paragraph', text: '8.1 Suppliers are responsible for the accuracy of their listings.' },
      {
        kind: 'paragraph',
        text: '8.2 Each listing should contain sufficient information for customers to understand the equipment or service being offered.',
      },
      { kind: 'paragraph', text: '8.3 Listings should identify, where applicable:' },
      {
        kind: 'list',
        items: [
          'Equipment name.',
          'Equipment category.',
          'Description.',
          'Photographs.',
          'Rental price.',
          'Rental duration.',
          'Availability.',
          'Quantity.',
          'Dimensions or specifications.',
          'Condition.',
          'Delivery options.',
          'Collection arrangements.',
          'Installation requirements.',
          'Security deposit requirements.',
          'Relevant limitations.',
        ],
      },
      {
        kind: 'paragraph',
        text: '8.4 Suppliers must not publish listings for equipment they do not own, control or have legitimate authority to rent.',
      },
      {
        kind: 'paragraph',
        text: '8.5 Suppliers must not publish misleading stock photographs as if they depict their actual equipment where doing so would mislead customers.',
      },
      { kind: 'paragraph', text: '8.6 Atelier Pavilion may review listings and request corrections.' },
      {
        kind: 'paragraph',
        text: '8.7 Atelier Pavilion may restrict, hide or remove listings that violate platform standards or applicable law.',
      },
      {
        kind: 'paragraph',
        text: '8.8 Listing moderation does not mean Atelier Pavilion independently guarantees every listing\'s accuracy.',
      },
      {
        kind: 'paragraph',
        text: '8.9 Suppliers must promptly update listings when equipment becomes unavailable, damaged or otherwise unsuitable for rental.',
      },
    ],
  },
  {
    id: 'terms-search',
    number: '9',
    title: 'SEARCH, DISCOVERY AND MARKETPLACE VISIBILITY',
    blocks: [
      {
        kind: 'paragraph',
        text: '9.1 Atelier Pavilion may provide search, sorting, filtering and recommendation features.',
      },
      {
        kind: 'paragraph',
        text: '9.2 Search results may be influenced by relevance, category, location, availability, listing quality, supplier responsiveness, user preferences and other disclosed ranking factors.',
      },
      {
        kind: 'paragraph',
        text: '9.3 Atelier Pavilion may provide sponsored placements or promotional visibility.',
      },
      {
        kind: 'paragraph',
        text: '9.4 Sponsored placements must be clearly distinguishable from ordinary organic listings.',
      },
      {
        kind: 'paragraph',
        text: '9.5 Payment for advertising or promotional visibility must not be represented as a guarantee of bookings.',
      },
      {
        kind: 'paragraph',
        text: '9.6 Atelier Pavilion may change ranking systems to improve marketplace quality, relevance, fairness and user experience.',
      },
      {
        kind: 'paragraph',
        text: '9.7 Suppliers must not manipulate search results through fake accounts, artificial engagement or misleading information.',
      },
    ],
  },
  {
    id: 'terms-bookings',
    number: '10',
    title: 'BOOKINGS AND RENTAL ARRANGEMENTS',
    blocks: [
      { kind: 'paragraph', text: '10.1 A booking request is not necessarily a confirmed rental agreement.' },
      {
        kind: 'paragraph',
        text: '10.2 A booking becomes confirmed according to the confirmation process displayed on the platform and any agreement between the customer and supplier.',
      },
      { kind: 'paragraph', text: '10.3 Before confirmation, customers should review:' },
      {
        kind: 'list',
        items: [
          'Equipment.',
          'Quantity.',
          'Rental dates.',
          'Rental duration.',
          'Rental price.',
          'Delivery costs.',
          'Collection costs.',
          'Installation charges.',
          'Security deposits.',
          'Damage responsibilities.',
          'Cancellation conditions.',
          'Any additional charges.',
        ],
      },
      {
        kind: 'paragraph',
        text: '10.4 Suppliers must communicate any material changes before the customer accepts the revised arrangement.',
      },
      {
        kind: 'paragraph',
        text: '10.5 Customers must not be charged undisclosed mandatory fees.',
      },
      {
        kind: 'paragraph',
        text: '10.6 Suppliers must not unilaterally increase agreed charges after confirmation except where the customer has accepted the change or applicable law permits it.',
      },
      {
        kind: 'paragraph',
        text: '10.7 The customer and supplier are responsible for agreeing on the specific rental arrangement unless Atelier Pavilion expressly undertakes a particular part of that transaction.',
      },
      {
        kind: 'paragraph',
        text: '10.8 Where the platform facilitates payment, the displayed payment terms and applicable payment-provider conditions will also apply.',
      },
      {
        kind: 'paragraph',
        text: '10.9 Customers should retain booking confirmations, receipts and communications.',
      },
      {
        kind: 'paragraph',
        text: '10.10 Suppliers should retain evidence of equipment handover, condition, delivery and collection where appropriate.',
      },
    ],
  },
  {
    id: 'terms-equipment',
    number: '11',
    title: 'RENTAL EQUIPMENT CONDITION AND RESPONSIBILITY',
    blocks: [
      {
        kind: 'paragraph',
        text: '11.1 Suppliers are responsible for providing equipment that is reasonably safe, functional and consistent with the agreed description.',
      },
      {
        kind: 'paragraph',
        text: '11.2 Suppliers must disclose known defects, limitations or material damage.',
      },
      {
        kind: 'paragraph',
        text: '11.3 Customers must use rented equipment responsibly and in accordance with reasonable instructions.',
      },
      {
        kind: 'paragraph',
        text: '11.4 Customers must not misuse, modify, sublet or transfer rented equipment without the supplier\'s consent where such consent is required.',
      },
      {
        kind: 'paragraph',
        text: '11.5 Responsibility for loss, theft or damage must be determined by the applicable rental agreement and relevant law.',
      },
      {
        kind: 'paragraph',
        text: '11.6 Suppliers should document equipment condition before delivery and after collection.',
      },
      { kind: 'paragraph', text: '11.7 Customers should promptly report defects or discrepancies.' },
      {
        kind: 'paragraph',
        text: '11.8 Atelier Pavilion may assist with communication and dispute reporting but does not automatically assume ownership of or responsibility for equipment supplied by independent businesses.',
      },
      {
        kind: 'paragraph',
        text: '11.9 Nothing in this section excludes liability that cannot lawfully be excluded.',
      },
    ],
  },
  {
    id: 'terms-rfq-system',
    number: '12',
    title: 'REQUEST FOR QUOTATION (RFQ) SYSTEM',
    blocks: [
      {
        kind: 'paragraph',
        text: '12.1 Atelier Pavilion may provide customers with a system for requesting quotations from relevant suppliers.',
      },
      { kind: 'paragraph', text: '12.2 An RFQ may include:' },
      {
        kind: 'list',
        items: [
          'Event category.',
          'Event date.',
          'Event location.',
          'Required rental items.',
          'Quantities.',
          'Specifications.',
          'Estimated budget.',
          'Delivery requirements.',
          'Setup requirements.',
          'Project description.',
          'Supporting documents.',
        ],
      },
      { kind: 'paragraph', text: '12.3 Customers must submit genuine and reasonably accurate RFQs.' },
      {
        kind: 'paragraph',
        text: '12.4 Atelier Pavilion may review RFQs for completeness, relevance, fraud indicators, duplication and compliance.',
      },
      {
        kind: 'paragraph',
        text: '12.5 Atelier Pavilion may distribute RFQs to suppliers whose services appear relevant to the customer\'s requirements.',
      },
      {
        kind: 'paragraph',
        text: '12.6 Distribution does not guarantee that every supplier will receive every RFQ.',
      },
      {
        kind: 'paragraph',
        text: '12.7 Atelier Pavilion may limit the number of suppliers receiving a particular RFQ to protect customer experience and improve lead quality.',
      },
      {
        kind: 'paragraph',
        text: '12.8 Customers may receive quotations from independent suppliers.',
      },
      {
        kind: 'paragraph',
        text: '12.9 Suppliers are responsible for ensuring that their quotations are accurate and commercially valid.',
      },
      {
        kind: 'paragraph',
        text: '12.10 An RFQ is an invitation to submit a quotation and does not automatically create a binding contract between the customer and supplier.',
      },
      {
        kind: 'paragraph',
        text: '12.11 A contract arises only when the relevant parties accept an offer or otherwise enter into an agreement under applicable law.',
      },
    ],
  },
  {
    id: 'terms-rfq-fees',
    number: '13',
    title: 'RFQ UNLOCKING FEES',
    blocks: [
      {
        kind: 'paragraph',
        text: '13.1 Atelier Pavilion may charge eligible suppliers a fee to unlock protected details of an RFQ.',
      },
      {
        kind: 'paragraph',
        text: '13.2 RFQ unlocking fees are separate from monthly subscription fees.',
      },
      {
        kind: 'paragraph',
        text: '13.3 Unless a different rate is expressly displayed, the proposed standard unlocking fee is calculated as follows:',
      },
      { kind: 'feeFormula' },
      { kind: 'paragraph', text: '13.4 The proposed minimum unlocking fee is KES 50.' },
      { kind: 'paragraph', text: '13.5 The proposed maximum unlocking fee is KES 3,000.' },
      {
        kind: 'paragraph',
        text: '13.6 The fee calculation may also be expressed as the formula shown above.',
      },
      {
        kind: 'paragraph',
        text: '13.7 Where a customer provides a budget range, Atelier Pavilion may use the midpoint of that range to calculate the unlocking fee, provided this methodology is disclosed.',
      },
      {
        kind: 'paragraph',
        text: '13.8 Where no usable budget is provided, Atelier Pavilion may apply a clearly disclosed category-based or fixed fee.',
      },
      { kind: 'paragraph', text: '13.9 The exact unlocking price must be displayed before payment.' },
      {
        kind: 'paragraph',
        text: '13.10 Suppliers must be able to review the RFQ preview and decide whether the opportunity is relevant before purchasing access.',
      },
      {
        kind: 'paragraph',
        text: '13.11 Unlocking an RFQ purchases access to the specified commercial opportunity and does not guarantee:' ,
      },
      {
        kind: 'list',
        items: [
          'A successful quotation.',
          'A customer response.',
          'A booking.',
          'A signed contract.',
          'A minimum profit.',
          'A particular return on investment.',
        ],
      },
      {
        kind: 'paragraph',
        text: '13.12 RFQ unlocking fees are not automatically refundable simply because a supplier does not win the opportunity.',
      },
      {
        kind: 'paragraph',
        text: '13.13 Refunds or account credits may be considered where an RFQ is proven to be fraudulent, materially misrepresented, duplicated in a manner resulting in duplicate payment, or otherwise invalid under the applicable refund rules.',
      },
      {
        kind: 'paragraph',
        text: '13.14 Material changes to an already unlocked RFQ should not automatically require a second unlocking payment.',
      },
      {
        kind: 'paragraph',
        text: '13.15 The platform may introduce reasonable RFQ distribution and access controls.',
      },
      {
        kind: 'paragraph',
        text: '13.16 Atelier Pavilion may revise unlocking rates with advance notice and clear disclosure before the revised rates apply to new transactions.',
      },
      {
        kind: 'paragraph',
        text: '13.17 A revised fee must not retrospectively change the price of a completed transaction.',
      },
      {
        kind: 'paragraph',
        text: 'The live fee configuration, category fallbacks and distribution cap are shown below. They are read from platform configuration so that admin changes stay reflected here.',
      },
      { kind: 'feeConfig' },
    ],
  },
  {
    id: 'terms-rfq-payments',
    number: '14',
    title: 'RFQ PAYMENT METHODS AND AUTOMATIC BILLING',
    blocks: [
      {
        kind: 'paragraph',
        text: '14.1 Suppliers may be offered manual payment and other supported payment methods.',
      },
      {
        kind: 'paragraph',
        text: '14.2 Where automatic card billing is offered, it must be expressly enabled by the supplier.',
      },
      {
        kind: 'paragraph',
        text: '14.3 Automatic billing must not be enabled by default without appropriate consent.',
      },
      { kind: 'paragraph', text: '14.4 Suppliers using automatic billing may be able to configure:' },
      {
        kind: 'list',
        items: [
          'A default payment method.',
          'Daily spending limits.',
          'Monthly spending limits.',
          'Automatic payment preferences.',
          'Payment notifications.',
          'Transaction history.',
        ],
      },
      {
        kind: 'paragraph',
        text: '14.5 Suppliers must be shown the applicable charge and transaction purpose.',
      },
      { kind: 'paragraph', text: '14.6 If payment fails, the RFQ must remain locked.' },
      {
        kind: 'paragraph',
        text: '14.7 If a spending limit is reached, additional automatic charges must stop until the supplier authorises further spending or changes the applicable limit.',
      },
      {
        kind: 'paragraph',
        text: '14.8 Suppliers may disable automatic billing through their account settings, subject to any transaction already authorised or processing.',
      },
      {
        kind: 'paragraph',
        text: '14.9 Payment credentials must be handled through appropriately secured payment-provider systems.',
      },
      {
        kind: 'paragraph',
        text: '14.10 Atelier Pavilion must not store raw card security codes or unnecessary payment credentials.',
      },
    ],
  },
  {
    id: 'terms-subscriptions',
    number: '15',
    title: 'SUPPLIER SUBSCRIPTIONS',
    blocks: [
      {
        kind: 'paragraph',
        text: '15.1 Atelier Pavilion may offer free and paid supplier subscription plans.',
      },
      { kind: 'paragraph', text: '15.2 Subscription plans may include the packages shown below.' },
      { kind: 'plans' },
      {
        kind: 'paragraph',
        text: '15.3 Subscription features and limits must be displayed before purchase.',
      },
      {
        kind: 'paragraph',
        text: '15.4 Subscription prices are payable in advance for the applicable billing period.',
      },
      {
        kind: 'paragraph',
        text: '15.5 RFQ unlocking fees are not included in subscription prices unless expressly stated.',
      },
      {
        kind: 'paragraph',
        text: '15.6 Subscription benefits may change, provided changes are communicated appropriately and do not unlawfully remove rights already accrued.',
      },
      {
        kind: 'paragraph',
        text: '15.7 Suppliers may upgrade or downgrade where the platform makes the relevant functionality available.',
      },
      {
        kind: 'paragraph',
        text: '15.8 The effective date of a plan change and any price adjustment must be clearly displayed.',
      },
      {
        kind: 'paragraph',
        text: '15.9 Subscription renewal arrangements must be disclosed before the supplier commits.',
      },
      {
        kind: 'paragraph',
        text: '15.10 Suppliers must be able to view renewal dates and cancellation options.',
      },
      {
        kind: 'paragraph',
        text: '15.11 Failed subscription payments may result in restricted access to paid features after appropriate notification.',
      },
      {
        kind: 'paragraph',
        text: '15.12 Subscription expiry must not automatically result in deletion of business records, transaction history or customer data that must lawfully be retained.',
      },
      {
        kind: 'paragraph',
        text: '15.13 Where a supplier downgrades to a plan with fewer permitted active listings, the platform may restrict the number of active listings while preserving existing records.',
      },
      {
        kind: 'paragraph',
        text: '15.14 Any promotional or trial subscription must disclose its duration, applicable renewal price and cancellation requirements.',
      },
    ],
  },
  {
    id: 'terms-cancellation',
    number: '16',
    title: 'SUBSCRIPTION CANCELLATION AND RENEWAL',
    blocks: [
      {
        kind: 'paragraph',
        text: '16.1 Suppliers may cancel their subscriptions through the available account settings or by contacting the designated support channel.',
      },
      {
        kind: 'paragraph',
        text: '16.2 Cancellation should prevent future renewals once the cancellation takes effect.',
      },
      {
        kind: 'paragraph',
        text: '16.3 Where a subscription is cancelled during a paid period, access may continue until the end of that period unless the applicable terms or law provide otherwise.',
      },
      {
        kind: 'paragraph',
        text: '16.4 Subscription cancellation does not automatically cancel outstanding bookings, RFQ transactions or other independent obligations.',
      },
      {
        kind: 'paragraph',
        text: '16.5 Refunds for subscription payments are governed by applicable law and the separately published refund policy.',
      },
      {
        kind: 'paragraph',
        text: '16.6 Atelier Pavilion must not make cancellation unnecessarily difficult.',
      },
      {
        kind: 'paragraph',
        text: '16.7 Suppliers should receive confirmation of cancellation.',
      },
    ],
  },
  {
    id: 'terms-payment-processing',
    number: '17',
    title: 'PAYMENT PROCESSING',
    blocks: [
      {
        kind: 'paragraph',
        text: '17.1 Atelier Pavilion may use third-party payment service providers to process payments.',
      },
      {
        kind: 'paragraph',
        text: '17.2 Supported payment methods may include M-Pesa, bank payments and debit or credit cards, depending on availability.',
      },
      {
        kind: 'paragraph',
        text: '17.3 Payment processing may be subject to additional terms imposed by the payment provider.',
      },
      { kind: 'paragraph', text: '17.4 Users must provide accurate payment information.' },
      {
        kind: 'paragraph',
        text: '17.5 A payment is considered completed only after confirmation through the relevant payment-processing system.',
      },
      {
        kind: 'paragraph',
        text: '17.6 Users must not manipulate payment confirmations or attempt to exploit payment-system vulnerabilities.',
      },
      {
        kind: 'paragraph',
        text: '17.7 Duplicate payments, failed payments and disputed transactions will be reviewed using available transaction records.',
      },
      {
        kind: 'paragraph',
        text: '17.8 Where payment-provider charges or taxes apply, they must be disclosed as required.',
      },
      {
        kind: 'paragraph',
        text: '17.9 Atelier Pavilion will not request a user\'s full card security code through ordinary customer-support communications.',
      },
      { kind: 'paragraph', text: '17.10 Users should promptly report unauthorised transactions.' },
      { kind: 'providerNote' },
    ],
  },
  {
    id: 'terms-refunds',
    number: '18',
    title: 'REFUNDS AND CREDITS',
    blocks: [
      {
        kind: 'paragraph',
        text: '18.1 Refunds are assessed according to the nature of the transaction, the applicable agreement, the evidence available and applicable law.',
      },
      {
        kind: 'paragraph',
        text: '18.2 A request for a refund does not automatically establish entitlement to one.',
      },
      { kind: 'paragraph', text: '18.3 Refund categories may include:' },
      {
        kind: 'list',
        items: [
          'Duplicate payment.',
          'Unauthorised transaction.',
          'Failed service.',
          'Invalid RFQ.',
          'Fraudulent commercial opportunity.',
          'Incorrect platform charge.',
          'Eligible subscription payment.',
          'Other circumstances provided for by applicable law or policy.',
        ],
      },
      {
        kind: 'paragraph',
        text: '18.4 Refund requests should contain the transaction reference and relevant supporting information.',
      },
      {
        kind: 'paragraph',
        text: '18.5 Atelier Pavilion may investigate a refund request before deciding its outcome.',
      },
      { kind: 'paragraph', text: '18.6 Refund decisions must be documented.' },
      {
        kind: 'paragraph',
        text: '18.7 Where a refund is approved, it will ordinarily be processed through the original payment method where technically and legally possible.',
      },
      {
        kind: 'paragraph',
        text: '18.8 Where a refund cannot reasonably be made through the original payment method, another lawful method may be agreed.',
      },
      {
        kind: 'paragraph',
        text: '18.9 Account credits must be clearly distinguished from cash refunds.',
      },
      { kind: 'paragraph', text: '18.10 Account credits must not be presented as cash refunds.' },
      {
        kind: 'paragraph',
        text: '18.11 Refund processing times may depend on the payment provider or financial institution.',
      },
      {
        kind: 'paragraph',
        text: '18.12 Nothing in these Terms removes mandatory consumer rights.',
      },
    ],
  },
  {
    id: 'terms-communication',
    number: '19',
    title: 'CUSTOMER AND SUPPLIER COMMUNICATION',
    blocks: [
      {
        kind: 'paragraph',
        text: '19.1 Atelier Pavilion may provide messaging and communication tools.',
      },
      { kind: 'paragraph', text: '19.2 Users must communicate respectfully.' },
      {
        kind: 'paragraph',
        text: '19.3 Users must not use messaging tools for harassment, threats, fraud, spam or unlawful conduct.',
      },
      {
        kind: 'paragraph',
        text: '19.4 Users must not distribute malicious links, malware or unauthorised advertising.',
      },
      {
        kind: 'paragraph',
        text: '19.5 Users should avoid sharing unnecessary sensitive personal information.',
      },
      {
        kind: 'paragraph',
        text: '19.6 Atelier Pavilion may investigate reports of abusive or fraudulent communications.',
      },
      {
        kind: 'paragraph',
        text: '19.7 Communications may be processed for service delivery, security, dispute resolution and other purposes explained in the Privacy Policy.',
      },
      {
        kind: 'paragraph',
        text: '19.8 Access to communications by authorised personnel must be restricted to legitimate operational, safety, legal or support purposes.',
      },
    ],
  },
  {
    id: 'terms-reviews',
    number: '20',
    title: 'REVIEWS AND RATINGS',
    blocks: [
      {
        kind: 'paragraph',
        text: '20.1 Users may be permitted to submit reviews or ratings based on genuine marketplace experiences.',
      },
      {
        kind: 'paragraph',
        text: '20.2 Reviews must be honest, relevant and based on actual interactions.',
      },
      { kind: 'paragraph', text: '20.3 Users must not submit:' },
      {
        kind: 'list',
        items: [
          'Fake reviews.',
          'Reviews purchased or incentivised without appropriate disclosure.',
          'Threatening content.',
          'Private personal information.',
          'Defamatory or unlawful material.',
          'Reviews intended to extort another user.',
        ],
      },
      {
        kind: 'paragraph',
        text: '20.4 Suppliers must not threaten customers to remove legitimate negative reviews.',
      },
      {
        kind: 'paragraph',
        text: '20.5 Atelier Pavilion may remove reviews that violate applicable rules.',
      },
      {
        kind: 'paragraph',
        text: '20.6 Atelier Pavilion may investigate credible complaints about review manipulation.',
      },
      {
        kind: 'paragraph',
        text: '20.7 Moderation of a review does not necessarily mean that Atelier Pavilion has independently determined the underlying commercial dispute.',
      },
    ],
  },
  {
    id: 'terms-prohibited',
    number: '21',
    title: 'PROHIBITED ACTIVITIES',
    blocks: [
      { kind: 'paragraph', text: 'Users must not:' },
      {
        kind: 'list',
        items: [
          '21.1 Commit fraud.',
          '21.2 Impersonate another person or business.',
          '21.3 Publish fake equipment listings.',
          '21.4 Publish fraudulent RFQs.',
          '21.5 Manipulate marketplace rankings.',
          '21.6 Use automated systems to scrape or harvest platform data without authorisation.',
          '21.7 Attempt unauthorised access to platform systems.',
          '21.8 Distribute malicious software.',
          '21.9 Circumvent payment systems.',
          '21.10 Manipulate subscriptions or RFQ unlocking processes.',
          '21.11 Create multiple accounts to evade restrictions.',
          '21.12 Publish stolen or unauthorised photographs.',
          '21.13 Infringe intellectual property rights.',
          '21.14 Use customer information for unrelated marketing without a lawful basis.',
          '21.15 Harass or threaten other users.',
          '21.16 Engage in discrimination or unlawful conduct.',
          '21.17 Use Atelier Pavilion for activities prohibited by Kenyan law.',
          '21.18 Interfere with platform availability or security.',
        ],
      },
    ],
  },
  {
    id: 'terms-verification',
    number: '22',
    title: 'VERIFICATION AND TRUST',
    blocks: [
      {
        kind: 'paragraph',
        text: '22.1 Atelier Pavilion may offer supplier verification.',
      },
      {
        kind: 'paragraph',
        text: '22.2 Verification may involve checking business details, contact information and supporting documentation.',
      },
      {
        kind: 'paragraph',
        text: '22.3 Verification requirements may vary according to supplier type and applicable risk.',
      },
      {
        kind: 'paragraph',
        text: '22.4 Verification is not a guarantee that a supplier will always perform satisfactorily.',
      },
      {
        kind: 'paragraph',
        text: '22.5 Verification status may be withdrawn where information is false, outdated, misleading or otherwise no longer reliable.',
      },
      {
        kind: 'paragraph',
        text: '22.6 Suppliers must cooperate with reasonable verification requests.',
      },
      {
        kind: 'paragraph',
        text: '22.7 Verification must not be sold as an automatic consequence of purchasing a higher subscription.',
      },
    ],
  },
  {
    id: 'terms-disputes',
    number: '23',
    title: 'CANCELLATIONS AND BOOKING DISPUTES',
    blocks: [
      {
        kind: 'paragraph',
        text: '23.1 Customers and suppliers should agree on clear cancellation terms before confirming a rental.',
      },
      {
        kind: 'paragraph',
        text: '23.2 Cancellation charges, where applicable, must be disclosed before booking confirmation.',
      },
      { kind: 'paragraph', text: '23.3 Disputes may arise concerning:' },
      {
        kind: 'list',
        items: [
          'Late delivery.',
          'Non-delivery.',
          'Equipment condition.',
          'Incorrect quantities.',
          'Damaged equipment.',
          'Unavailability.',
          'Deposit deductions.',
          'Refunds.',
          'Cancellation charges.',
          'Failure to collect equipment.',
        ],
      },
      {
        kind: 'paragraph',
        text: '23.4 Users should first attempt reasonable direct resolution.',
      },
      {
        kind: 'paragraph',
        text: '23.5 Users may report unresolved disputes to Atelier Pavilion.',
      },
      {
        kind: 'paragraph',
        text: '23.6 Atelier Pavilion may request booking confirmations, messages, photographs, receipts and other evidence.',
      },
      {
        kind: 'paragraph',
        text: '23.7 Atelier Pavilion may facilitate communication and may take action within its platform powers.',
      },
      {
        kind: 'paragraph',
        text: '23.8 Unless expressly agreed otherwise, Atelier Pavilion is not an arbitrator or guarantor of every rental contract.',
      },
      {
        kind: 'paragraph',
        text: '23.9 Nothing in these Terms prevents a user from exercising legal rights or pursuing remedies through an appropriate dispute-resolution mechanism or court.',
      },
    ],
  },
  {
    id: 'terms-ip',
    number: '24',
    title: 'INTELLECTUAL PROPERTY',
    blocks: [
      {
        kind: 'paragraph',
        text: '24.1 Atelier Pavilion and its licensors retain rights in the platform\'s software, branding, interface, designs, logos, graphics, content and other protected materials.',
      },
      {
        kind: 'paragraph',
        text: '24.2 Users must not copy, reproduce, distribute, reverse engineer or commercially exploit protected platform materials without appropriate permission.',
      },
      {
        kind: 'paragraph',
        text: '24.3 Suppliers retain ownership of content they lawfully own and upload.',
      },
      {
        kind: 'paragraph',
        text: '24.4 By uploading content, suppliers grant Atelier Pavilion a non-exclusive, worldwide, royalty-free licence to host, store, reproduce, display, format, distribute and use that content to the extent reasonably necessary to operate, promote and improve the marketplace.',
      },
      {
        kind: 'paragraph',
        text: '24.5 This licence includes displaying listings, thumbnails, supplier profiles and related content through authorised platform channels.',
      },
      {
        kind: 'paragraph',
        text: '24.6 Users confirm that they have the rights necessary to upload and license their content.',
      },
      {
        kind: 'paragraph',
        text: '24.7 The licence does not transfer ownership of the user\'s intellectual property to Atelier Pavilion.',
      },
      {
        kind: 'paragraph',
        text: '24.8 Users may request removal of content, subject to legitimate transaction, legal, security and record-retention requirements.',
      },
      {
        kind: 'paragraph',
        text: '24.9 Atelier Pavilion may remove content that infringes intellectual property rights or applicable law.',
      },
    ],
  },
  {
    id: 'terms-ugc',
    number: '25',
    title: 'USER-GENERATED CONTENT',
    blocks: [
      {
        kind: 'paragraph',
        text: '25.1 Users may submit photographs, videos, descriptions, reviews and other content.',
      },
      {
        kind: 'paragraph',
        text: '25.2 Users are responsible for the accuracy and legality of submitted content.',
      },
      {
        kind: 'paragraph',
        text: '25.3 Content must not violate another person\'s privacy, publicity rights or intellectual property rights.',
      },
      {
        kind: 'paragraph',
        text: '25.4 Users must obtain necessary permissions before publishing identifiable photographs or recordings of other people.',
      },
      {
        kind: 'paragraph',
        text: '25.5 Atelier Pavilion may moderate user-generated content.',
      },
      {
        kind: 'paragraph',
        text: '25.6 Atelier Pavilion may use appropriately licensed content in marketplace displays and platform promotional materials, subject to the applicable licence and user choices.',
      },
      {
        kind: 'paragraph',
        text: '25.7 Users must not upload content containing unlawful material or malicious code.',
      },
    ],
  },
  {
    id: 'terms-privacy',
    number: '26',
    title: 'PRIVACY AND DATA PROTECTION',
    blocks: [
      { kind: 'paragraph', text: '26.1 Atelier Pavilion respects the privacy of its users.' },
      {
        kind: 'paragraph',
        text: '26.2 Personal data is processed in accordance with the separate Atelier Pavilion Privacy Policy and applicable data protection legislation.',
      },
      {
        kind: 'paragraph',
        text: '26.3 Users should read the Privacy Policy to understand:',
      },
      {
        kind: 'list',
        items: [
          'What information is collected.',
          'Why information is collected.',
          'How information is used.',
          'Who may receive information.',
          'How long information is retained.',
          'How information is protected.',
          'How privacy rights may be exercised.',
        ],
      },
      {
        kind: 'paragraph',
        text: '26.4 The Privacy Policy is a separate document and forms part of the platform\'s legal documentation framework.',
      },
      {
        kind: 'paragraph',
        text: '26.5 Acceptance of these Terms does not constitute blanket consent to every optional data-processing activity.',
      },
      {
        kind: 'paragraph',
        text: '26.6 Where consent is legally required, it must be obtained separately and appropriately.',
      },
    ],
  },
  {
    id: 'terms-third-party',
    number: '27',
    title: 'THIRD-PARTY SERVICES',
    blocks: [
      {
        kind: 'paragraph',
        text: '27.1 Atelier Pavilion may integrate third-party services.',
      },
      { kind: 'paragraph', text: '27.2 These may include:' },
      {
        kind: 'list',
        items: [
          'Payment providers.',
          'Email services.',
          'SMS services.',
          'Mapping services.',
          'Cloud hosting.',
          'Analytics.',
          'Customer-support tools.',
          'Identity-verification providers.',
          'Communication platforms.',
        ],
      },
      {
        kind: 'paragraph',
        text: '27.3 Third-party services may be subject to separate terms and privacy policies.',
      },
      {
        kind: 'paragraph',
        text: '27.4 Atelier Pavilion does not control every aspect of third-party services.',
      },
      {
        kind: 'paragraph',
        text: '27.5 Users should review relevant third-party terms where appropriate.',
      },
      {
        kind: 'paragraph',
        text: '27.6 Atelier Pavilion remains responsible for its own legal obligations when using third-party providers.',
      },
    ],
  },
  {
    id: 'terms-availability',
    number: '28',
    title: 'PLATFORM AVAILABILITY',
    blocks: [
      {
        kind: 'paragraph',
        text: '28.1 Atelier Pavilion aims to maintain reliable platform availability.',
      },
      {
        kind: 'paragraph',
        text: '28.2 Temporary interruptions may occur because of maintenance, security updates, infrastructure issues, third-party outages or circumstances beyond reasonable control.',
      },
      {
        kind: 'paragraph',
        text: '28.3 Atelier Pavilion may conduct planned maintenance.',
      },
      {
        kind: 'paragraph',
        text: '28.4 Where reasonably practical, material planned interruptions should be communicated in advance.',
      },
      {
        kind: 'paragraph',
        text: '28.5 Atelier Pavilion may temporarily restrict certain functions to protect users or the platform.',
      },
      {
        kind: 'paragraph',
        text: '28.6 No guarantee of uninterrupted or error-free availability is made.',
      },
      {
        kind: 'paragraph',
        text: '28.7 This section does not exclude liability where the law does not permit exclusion.',
      },
    ],
  },
  {
    id: 'terms-suspension',
    number: '29',
    title: 'ACCOUNT SUSPENSION AND TERMINATION',
    blocks: [
      {
        kind: 'paragraph',
        text: '29.1 Atelier Pavilion may restrict, suspend or terminate an account where reasonably necessary because of:',
      },
      {
        kind: 'list',
        items: [
          'Fraud.',
          'Material misrepresentation.',
          'Serious policy violations.',
          'Payment abuse.',
          'Security threats.',
          'Unlawful activity.',
          'Repeated misconduct.',
          'Failure to satisfy legitimate verification requirements.',
          'Court orders or legal obligations.',
        ],
      },
      {
        kind: 'paragraph',
        text: '29.2 Where reasonably practicable, users should receive notice explaining the reason for an adverse account action.',
      },
      {
        kind: 'paragraph',
        text: '29.3 Users may be provided with an opportunity to appeal.',
      },
      {
        kind: 'paragraph',
        text: '29.4 Immediate temporary restrictions may be imposed where delay would create a significant security, financial or safety risk.',
      },
      {
        kind: 'paragraph',
        text: '29.5 Account termination does not automatically cancel lawful outstanding obligations.',
      },
      {
        kind: 'paragraph',
        text: '29.6 Financial records may be retained where required by law or legitimate legal and accounting purposes.',
      },
      {
        kind: 'paragraph',
        text: '29.7 Users may request account closure through the available process.',
      },
      {
        kind: 'paragraph',
        text: '29.8 Account closure and deletion of personal information are not necessarily identical processes because some records may require lawful retention.',
      },
    ],
  },
  {
    id: 'terms-liability',
    number: '30',
    title: 'LIMITATION OF LIABILITY',
    blocks: [
      {
        kind: 'paragraph',
        text: '30.1 To the extent permitted by law, Atelier Pavilion is not responsible for independent suppliers\' representations, equipment ownership, equipment condition, business practices or performance of contracts that Atelier Pavilion is not itself a party to.',
      },
      {
        kind: 'paragraph',
        text: '30.2 Atelier Pavilion does not guarantee that every supplier will accept a booking or that every customer will complete a transaction.',
      },
      {
        kind: 'paragraph',
        text: '30.3 Atelier Pavilion does not guarantee a particular financial return from RFQ unlocking.',
      },
      {
        kind: 'paragraph',
        text: '30.4 Atelier Pavilion does not guarantee that all user-submitted content is accurate or complete.',
      },
      {
        kind: 'paragraph',
        text: '30.5 Nothing in these Terms excludes or limits liability for fraud, fraudulent misrepresentation, wilful misconduct, gross negligence where applicable, death or personal injury caused by negligence, breach of non-excludable statutory obligations or any other liability that cannot lawfully be excluded.',
      },
      {
        kind: 'paragraph',
        text: '30.6 Where a limitation of liability is legally permissible, it shall be interpreted narrowly and only to the extent permitted by applicable law.',
      },
    ],
  },
  {
    id: 'terms-indemnity',
    number: '31',
    title: 'INDEMNITY',
    blocks: [
      {
        kind: 'paragraph',
        text: '31.1 A user may be responsible for losses reasonably arising from their unlawful conduct, fraud, infringement of third-party rights or material breach of these Terms.',
      },
      {
        kind: 'paragraph',
        text: '31.2 Any indemnity under these Terms is subject to applicable law.',
      },
      {
        kind: 'paragraph',
        text: '31.3 No indemnity shall require a consumer to surrender a mandatory statutory right.',
      },
      {
        kind: 'paragraph',
        text: '31.4 Atelier Pavilion will take reasonable steps to notify an affected user of a relevant claim where appropriate.',
      },
    ],
  },
  {
    id: 'terms-changes',
    number: '32',
    title: 'CHANGES TO THE PLATFORM AND TERMS',
    blocks: [
      {
        kind: 'paragraph',
        text: '32.1 Atelier Pavilion may update platform features, pricing structures, operational processes and legal terms.',
      },
      {
        kind: 'paragraph',
        text: '32.2 Material changes to these Terms should be communicated through appropriate channels.',
      },
      {
        kind: 'paragraph',
        text: '32.3 Users may be required to accept revised Terms before continuing to use particular services where legally appropriate.',
      },
      { kind: 'paragraph', text: '32.4 Revised Terms should display an effective date.' },
      {
        kind: 'paragraph',
        text: '32.5 Changes will not retrospectively alter completed transactions unless permitted by law or expressly agreed.',
      },
    ],
  },
  {
    id: 'terms-complaints',
    number: '33',
    title: 'COMPLAINTS AND DISPUTE RESOLUTION',
    blocks: [
      {
        kind: 'paragraph',
        text: '33.1 Users may submit complaints through the official support channels.',
      },
      {
        kind: 'paragraph',
        text: '33.2 Complaints should include sufficient information to identify the issue.',
      },
      {
        kind: 'paragraph',
        text: '33.3 Atelier Pavilion will make reasonable efforts to investigate and respond.',
      },
      {
        kind: 'paragraph',
        text: '33.4 The parties should attempt to resolve disputes through good-faith communication.',
      },
      {
        kind: 'paragraph',
        text: '33.5 Where appropriate, mediation or another mutually agreed dispute-resolution process may be considered.',
      },
      {
        kind: 'paragraph',
        text: '33.6 Nothing in this section prevents a user from approaching a competent regulator, tribunal or court.',
      },
    ],
  },
  {
    id: 'terms-law',
    number: '34',
    title: 'GOVERNING LAW AND JURISDICTION',
    blocks: [
      {
        kind: 'paragraph',
        text: '34.1 These Terms are governed by the laws of the Republic of Kenya.',
      },
      {
        kind: 'paragraph',
        text: '34.2 Subject to mandatory consumer rights and applicable jurisdictional rules, disputes relating to these Terms may be submitted to the competent courts of Kenya.',
      },
      {
        kind: 'paragraph',
        text: '34.3 Nothing in this section removes rights that applicable law gives a user to pursue a claim in another competent forum.',
      },
    ],
  },
  {
    id: 'terms-severability',
    number: '35',
    title: 'SEVERABILITY',
    blocks: [
      {
        kind: 'paragraph',
        text: 'If any provision of these Terms is held invalid, unlawful or unenforceable, the remaining provisions will continue to apply to the extent legally possible.',
      },
    ],
  },
  {
    id: 'terms-waiver',
    number: '36',
    title: 'NO WAIVER',
    blocks: [
      {
        kind: 'paragraph',
        text: 'Failure to enforce a provision does not automatically constitute a waiver of the right to enforce it later.',
      },
    ],
  },
  {
    id: 'terms-agreement',
    number: '37',
    title: 'ENTIRE AGREEMENT',
    blocks: [
      {
        kind: 'paragraph',
        text: 'These Terms, together with applicable additional agreements and policies, form the agreement governing the relevant use of Atelier Pavilion.',
      },
      {
        kind: 'paragraph',
        text: 'They do not override any mandatory rights or obligations imposed by applicable law.',
      },
    ],
  },
  {
    id: 'terms-contact-information',
    number: '38',
    title: 'CONTACT INFORMATION',
    blocks: [
      { kind: 'paragraph', text: 'For questions relating to these Terms:' },
      {
        kind: 'definitions',
        items: [
          { term: 'Atelier Pavilion', text: '[INSERT REGISTERED COMPANY NAME]' },
          { term: 'Company', text: '[INSERT REGISTERED COMPANY NAME]' },
          { term: 'Address', text: '[INSERT ADDRESS]' },
          { term: 'Email', text: '[INSERT OFFICIAL EMAIL]' },
          { term: 'Website', text: '[INSERT WEBSITE]' },
          { term: 'Telephone', text: '[INSERT OFFICIAL TELEPHONE NUMBER]' },
        ],
      },
      { kind: 'note', text: 'END OF TERMS OF SERVICE' },
    ],
  },
];
