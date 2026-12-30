// id|name|other accepted spellings (id = ISO numeric code used by the map)
const DATA = {
"Africa":`012|Algeria
024|Angola
204|Benin
072|Botswana
854|Burkina Faso
108|Burundi
132|Cabo Verde|Cape Verde
120|Cameroon
140|Central African Republic|CAR
148|Chad
174|Comoros
180|Democratic Republic of the Congo|DRC,DR Congo
178|Republic of the Congo|Congo,Congo Brazzaville
384|Ivory Coast|Cote d'Ivoire
262|Djibouti
818|Egypt
226|Equatorial Guinea
232|Eritrea
748|Eswatini|Swaziland
231|Ethiopia
266|Gabon
270|Gambia
288|Ghana
324|Guinea
624|Guinea-Bissau
404|Kenya
426|Lesotho
430|Liberia
434|Libya
450|Madagascar
454|Malawi
466|Mali
478|Mauritania
480|Mauritius
504|Morocco
508|Mozambique
516|Namibia
562|Niger
566|Nigeria
646|Rwanda
678|Sao Tome and Principe
686|Senegal
690|Seychelles
694|Sierra Leone
706|Somalia
710|South Africa
728|South Sudan
729|Sudan
834|Tanzania
768|Togo
788|Tunisia
800|Uganda
894|Zambia
716|Zimbabwe`,
"Asia":`004|Afghanistan
051|Armenia
031|Azerbaijan
048|Bahrain
050|Bangladesh
064|Bhutan
096|Brunei
116|Cambodia
156|China
196|Cyprus
268|Georgia
356|India
360|Indonesia
364|Iran
368|Iraq
376|Israel
392|Japan
400|Jordan
398|Kazakhstan
414|Kuwait
417|Kyrgyzstan
418|Laos
422|Lebanon
458|Malaysia
462|Maldives
496|Mongolia
104|Myanmar|Burma
524|Nepal
408|North Korea
512|Oman
586|Pakistan
275|Palestine
608|Philippines
634|Qatar
682|Saudi Arabia
702|Singapore
410|South Korea
144|Sri Lanka
760|Syria
158|Taiwan
762|Tajikistan
764|Thailand
626|Timor-Leste|East Timor
792|Turkey|Turkiye
795|Turkmenistan
784|United Arab Emirates|UAE
860|Uzbekistan
704|Vietnam
887|Yemen`,
"Europe":`008|Albania
020|Andorra
040|Austria
112|Belarus
056|Belgium
070|Bosnia and Herzegovina|Bosnia
100|Bulgaria
191|Croatia
203|Czechia|Czech Republic
208|Denmark
233|Estonia
246|Finland
250|France
276|Germany
300|Greece
348|Hungary
352|Iceland
372|Ireland
380|Italy
983|Kosovo
428|Latvia
438|Liechtenstein
440|Lithuania
442|Luxembourg
470|Malta
498|Moldova
492|Monaco
499|Montenegro
528|Netherlands|Holland
807|North Macedonia|Macedonia
578|Norway
616|Poland
620|Portugal
642|Romania
643|Russia
674|San Marino
688|Serbia
703|Slovakia
705|Slovenia
724|Spain
752|Sweden
756|Switzerland
804|Ukraine
826|United Kingdom|UK,Britain,Great Britain
336|Vatican City|Vatican`,
"North America":`028|Antigua and Barbuda|Antigua
044|Bahamas
052|Barbados
084|Belize
124|Canada
188|Costa Rica
192|Cuba
212|Dominica
214|Dominican Republic
222|El Salvador
308|Grenada
320|Guatemala
332|Haiti
340|Honduras
388|Jamaica
484|Mexico
558|Nicaragua
591|Panama
659|Saint Kitts and Nevis|St Kitts
662|Saint Lucia|St Lucia
670|Saint Vincent and the Grenadines|St Vincent
780|Trinidad and Tobago|Trinidad
840|United States|USA,US,America,United States of America`,
"South America":`032|Argentina
068|Bolivia
076|Brazil
152|Chile
170|Colombia
218|Ecuador
328|Guyana
600|Paraguay
604|Peru
740|Suriname
858|Uruguay
862|Venezuela`,
"Oceania":`036|Australia
242|Fiji
296|Kiribati
584|Marshall Islands
583|Micronesia
520|Nauru
554|New Zealand
585|Palau
598|Papua New Guinea|PNG
882|Samoa
090|Solomon Islands
776|Tonga
798|Tuvalu
548|Vanuatu`
};
// Dots for tiny countries: id:[longitude, latitude]
const DOTS = {"020":[1.6,42.5],"028":[-61.8,17.1],"048":[50.55,26],"052":[-59.55,13.17],"132":[-23.6,15.1],"174":[43.3,-11.7],"212":[-61.37,15.42],"296":[173,1.4],"308":[-61.68,12.1],"336":[12.45,41.9],"438":[9.55,47.16],"462":[73.5,4.2],"470":[14.4,35.9],"480":[57.55,-20.25],"492":[7.42,43.74],"520":[166.93,-.53],"583":[158.2,6.9],"584":[171.2,7.1],"585":[134.5,7.5],"659":[-62.75,17.34],"662":[-60.98,13.9],"670":[-61.2,13.25],"674":[12.46,43.94],"678":[6.6,.3],"690":[55.45,-4.68],"702":[103.82,1.35],"776":[-175.2,-21.18],"798":[179.2,-8.5],"882":[-172.1,-13.76]};
