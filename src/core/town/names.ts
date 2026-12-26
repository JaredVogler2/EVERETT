// What people are called. Every list was made up at a desk from many places.
// Nobody here is anybody: pairs that belong to a well-known person are never
// put together (see PAIRED below), and no two residents share a whole name.
import { CAST, LATER } from '../cast.ts';

const list = (s: string): string[] => s.trim().split(/\s+/);

const SHE_NAMES = list(`
Abena Adaeze Adela Agnes Aiko Alba Alma Amina Anaïs Anneke Anwen Araceli Asha Astrid Aurelie Ayla Beatriz Bernadette Berta Bettina Blessing Brigid Bronagh Camila Carmela Cecily Chiara Chipo Clemence Consuelo Corazon Cosima
Dalia Damaris Daphne Delphine Dilys Dorothea Ebele Edith Eilidh Ekaterina Eleni Elspeth Enid Esi Esperanza Estelle Eudora Fadila Farida Fatou Fern Flora Freya Galina Genevieve Gilda Ginevra Greta Gwen Halima Hanne Harriet Hedda Henrike Hester Hilda Hiwot
Ida Ileana Imani Inga Iphigenia Irina Isaura Ivy Jacinta Jelena Joelle Josefa Jovana Juno Kaia Kamala Katya Keiko Kerensa Khadija Kirsten Lakshmi Leonie Leocadia Liesl Lilias Linh Lourdes Lucinda Ludmila Luz Maeve Magda Mahalia Mai Malin Manuela Marguerite Maribel Marisol Marit Mavis Meena Mercy Mireille Mirela Moira Muriel
Nadia Nalini Naoko Neema Ngozi Nilufar Nirmala Noor Odette Olena Olive Oona Orla Ottilie Palesa Paloma Parveen Pearl Perpetua Petra Philippa Phuong Pilar Prudence Quyen Rabia Radha Ramona Renske Rhoda Rosalind Rosamund Rukmini Sabela Saoirse Sarita Seraphina Shirin Sibyl Signe Sigrid Solveig Soraya Sunniva Svetlana
Tabitha Tamsin Tansy Teodora Thandiwe Theodora Thuy Tilda Tove Trinh Uma Ursula Valentina Vera Verity Violeta Wanda Wilhelmina Winifred Xiomara Yael Yasmin Yetunde Yolanda Yuki Zahra Zainab Zdenka Zinnia Zora`);

const HE_NAMES = list(`
Abel Absalom Adebayo Aldous Alejo Amadou Ambrose Anders Andrei Anselm Anton Aram Arjun Arlo Asa Augustin Baptiste Barnaby Bartek Basil Bastian Benedict Benoit Bertil Bjorn Bohdan Boris Caleb Casimir Cato Cedric Chidi Clement Conrad Cormac Cosmo Cyrus
Dagfinn Damian Danilo Darius Demetrio Desmond Diarmuid Dimitri Dinesh Dmitri Domingo Donovan Dragan Duarte Edmund Efrain Eino Elias Eliseo Emeka Emil Enoch Erasmo Ernesto Esteban Evander Ezekiel Fabian Farouk Felipe Fergus Fidel Finbar Florian Folke Franco
Gabor Gareth Gaspard Gerhard Ghassan Gideon Gilberto Giorgos Goran Grigor Guillermo Gunnar Hakim Hamish Harish Hector Heinrich Henrik Hiroshi Horatio Hugo Humphrey Idris Ignacio Ilya Imre Ingmar Isidro Ivo Jabari Jairo Janos Jarek Jasper Javier Jerome Joaquin Joris Josiah Jovan Jude Junius
Kaleb Kamal Karsten Kasimir Kenji Khalid Kofi Konrad Kwabena Kwame Lamar Lars Laszlo Leandro Leopold Linwood Lorcan Lorenzo Lucian Ludovic Luka Magnus Malachi Malik Manfred Marek Matthias Maurice Mehmet Mihai Milan Milos Minh Mordecai Moses Mustafa Nabil Nasir Nestor Nikhil Nils Obadiah Octavio Olaf Omar Orlando Osei Oskar Otis Otto
Pablo Pascal Patrice Pavel Pedro Percival Piotr Quentin Quincy Rafael Rajiv Ramón Rashid Reinhold Renato Rhys Rocco Roland Rolf Rufus Ruslan Rutger Samir Sanjay Santos Sergei Seydou Silas Simeon Soren Stefan Sven Tadeusz Tariq Teodor Thaddeus Tibor Tobias Tomasz Torsten Tunde Tycho
Ulises Urban Vadim Valentin Vasil Viktor Vikram Vito Vivek Waldo Wendell Wilfred Wojtek Yannick Yusuf Zacarias Zoltan`);

const THEY_NAMES = list('Alix Amari Ash Bay Blair Briar Cove Devon Ellis Emerson Fen Gale Haven Indigo Jules Kerry Lark Linden Lowen Marlow Merrin Moss Nico Onyx Perry Quill Reese Rowan Sage Shay Sidney Sky Sorrel Tavi Teal Vesper Wynn Yarrow');

const LAST_NAMES = list(`
Abara Abascal Achterberg Adeyemi Aguado Ahearn Albescu Aldana Alderwick Almazan Amsel Andrade Anquetil Arceneaux Ardelean Asante Ashdown Aubertin Ayodele Bakshi Balogun Banerji Barbosa Barrowclough Basri Bassett Batista Belarmino Benitez Berglund Bhandari Bielak Birdsall Blackwood Bloodworth Boateng Bogdan Bohannon Bonheur Borowski Boudreau Bracegirdle Brannigan Brightwell Brisco Budd Bui Burkett
Cabrera Calloway Canty Capaldo Cardoso Carrow Castellan Catterall Chaudhry Chisholm Cisneros Clutterbuck Coffey Colquhoun Comeaux Corrigan Cortez Couvillion Cowdrey Crabtree Crockett Cullinane Czerny Daigle Dalisay Dandridge Danjuma Darrow Deleon Demarest Desrosiers Dhillon Diallo Dietrich Dimaculangan Dobrev Doucet Drummond Duplessis Durand Dyer
Eberhart Eckersley Edet Egerton Ekwueme Elmahdi Emberton Engstrom Escobedo Esposito Eubanks Eze Fairweather Falkner Farrant Fenwick Ferreira Fitzhugh Flanagan Fofanah Fontenot Forde Fothergill Fournier Fukuda Gadsden Galarza Galloway Gantt Garrity Gebre Ghosh Gilliam Glasspool Goncalves Gorski Goulding Granger Greaves Guidry Guillory Gulati Gutteridge
Haddad Halvorsen Hamadi Hardcastle Harjo Hashimoto Hathersage Haverford Hazlewood Hebert Heffernan Heyward Hingley Hoang Hollings Holmquist Horvat Huckabee Hussain Ibarra Idowu Ikeda Inman Ishikawa Iversen Jablonski Jankowski Jarrell Jensen Jimoh Joubert Juarez Kaczmarek Kallas Kamau Kapoor Karlsson Kaur Keating Kessler Khoury Kimura Kipling Kirchner Kovac Kowalczyk Krishnan Kruger Kuznets Kwarteng
Labelle Lachance Ladipo Lambrou Landry Larkspur Lattimore Leclerc Ledbetter Leung Lindqvist Lightfoot Lockhart Lombardi Lovelace Ludlow Lyngstad Mabry Machado Madaki Magbanua Mahmoud Maldonado Mancuso Manigault Marchetti Marsden Matsuda Mbeki Mcallister Mcdermott Mcgarrity Melancon Mendoza Mercado Middleton Mikkelsen Milosz Mishra Moncrief Montoya Moravec Mukherjee Musgrove Mwangi
Nakagawa Naquin Navarro Ndiaye Nesbitt Nettles Nguyen Nikolaidis Nkemelu Novotny Nowak Nunez Oakden Obando Obuya Ocampo Odom Ogunbanjo Okafor Okonjo Olander Olufsen Onwudiwe Orozco Osterberg Otieno Oyelaran Pacheco Padgett Palakkal Papadakis Paredes Pashley Patwardhan Pemberton Penhallow Peralta Petrosyan Pettigrew Pham Pickering Pinckney Pokorny Polanco Poole Prejean Pritchett Prudhomme Quigley Quintana Quist
Rademaker Rafferty Rahimi Ramaswamy Ravenel Reddick Renshaw Reyes Rhodes Richter Rojas Romero Rosewarne Rudzinski Ruiz Rustamov Rutledge Saavedra Sadler Saito Salazar Salonga Sandoval Santangelo Sarkisian Savoie Scarborough Schaefer Sekibo Seabrook Selassie Sengupta Serrano Shackleford Shimizu Siddiqui Simmonds Sinclair Solano Somerset Sorensen Spurlock Stanhope Stojanov Strickland Suleiman Sundaram Swearingen Szabo
Tamayo Tanaka Tavares Telfair Tessier Thibodeaux Thorne Threlkeld Tiwari Tolliver Tomlin Torvald Tran Trevino Trosclair Truong Turay Twitty Ueda Umeh Underhill Urbina Uzoma Vaccaro Valdez Vandermeer Varga Vasquez Venkat Verdin Vergara Verhoeven Villanueva Virtanen Vo Volkov Waddell Wainwright Wakefield Waring Weatherby Wetherill Whitlock Wickliffe Wilcox Wojcik Woolfolk Worthington Wrenfield
Yamada Yancey Yarbrough Yeboah Yilmaz Yoder Zabala Zamora Zapata Zelaya Zielinski Zogby Zubair Zumwalt`);

/** People the reader may have heard of. These two halves never meet here. */
export const PAIRED = 'Amadou Diallo|Gerhard Richter|Rufus Wainwright|Lamar Odom|Emeka Okafor|Hester Stanhope|Elias Khoury|Leandro Barbosa|Leandro Paredes|Wilfred Benitez|Rafael Benitez|Orlando Cabrera|Otto Kruger|Lars Mikkelsen|Sven Lindqvist|Magda Szabo|Gabor Szabo|Jerome Boateng|Pablo Sandoval|Beatriz Haddad|Rajiv Kapoor|Sanjay Kapoor|Arjun Kapoor|Sanjay Mishra|Nasir Hussain|Yuki Shimizu|Hector Villanueva|Sergei Volkov|Viktor Szabo';

const own = (names: string[], extra: string[]): string[] => { const seen = new Set(names); for (const n of extra) if (!seen.has(n)) { seen.add(n); names.push(n); } return names; };
/** Every first name there is, in one numbered row: hers, his, theirs, then the ones the story brought with it. */
export const FIRST: readonly string[] = own([...SHE_NAMES, ...HE_NAMES, ...THEY_NAMES], [...CAST, ...LATER].map(p => p.first));
export const LAST: readonly string[] = own([...LAST_NAMES], CAST.map(p => p.last));
export const HERS = [0, SHE_NAMES.length] as const, HIS = [SHE_NAMES.length, HE_NAMES.length] as const, THEIRS = [SHE_NAMES.length + HE_NAMES.length, THEY_NAMES.length] as const;
/** Surnames the generator may start a family with. The story keeps its own to itself. */
export const FAMILIES = LAST_NAMES.length;
export const firstNo = (s: string): number => FIRST.indexOf(s);
export const lastNo = (s: string): number => LAST.indexOf(s);

const kept = new Set(PAIRED.split('|').map(s => { const [a, b] = s.split(' '); return FIRST.indexOf(a) * 4096 + LAST.indexOf(b); }));
export const wellKnown = (first: number, last: number): boolean => kept.has(first * 4096 + last);
