/**
 * Citas con DOI o PMID de las fichas de conocimiento (auditoría del Revisor externo R-01, 2026-12-06, sección 1).
 * Sustituyen a los enlaces de portada (precisionnutrition.com, sportsnutritionsociety.org): cada afirmación se puede comprobar.
 */
export interface Src { label: string; url: string }
const s = (label: string, url: string): Src => ({ label, url });
export const WHO_DIET = s("OMS · Alimentación sana", "https://www.who.int/news-room/fact-sheets/detail/healthy-diet");
export const WHO_PA = s("OMS · Actividad física", "https://www.who.int/news-room/fact-sheets/detail/physical-activity");
export const FAO_EC = s("FAO · Guías alimentarias de Ecuador (GABAS)", "https://www.fao.org/nutrition/education/food-based-dietary-guidelines/regions/countries/ecuador/en/");
export const GABAS = s("MSP Ecuador · Guías alimentarias GABAS (2018)", "https://www.salud.gob.ec/guias-alimentarias-gabas/");
export const ACSM = s("ACSM · Guías de actividad física", "https://www.acsm.org/education-resources/trending-topics-resources/physical-activity-guidelines");
export const WHO_SUGARS = s("OMS (2015) · Guideline: Sugars intake for adults and children", "https://www.who.int/publications/i/item/9789241549028");
export const BULL_2020 = s("Bull et al., 2020 · Br J Sports Med · DOI 10.1136/bjsports-2020-102955 · PMID 33239350", "https://pubmed.ncbi.nlm.nih.gov/33239350/");
export const JOHNSTON_2014 = s("Johnston et al., 2014 · JAMA · DOI 10.1001/jama.2014.10397 · PMID 25182101", "https://pubmed.ncbi.nlm.nih.gov/25182101/");
export const SCHOENFELD_2019 = s("Schoenfeld, Grgic y Krieger, 2019 · J Sports Sci · DOI 10.1080/02640414.2018.1555906 · PMID 30558493", "https://pubmed.ncbi.nlm.nih.gov/30558493/");
export const HOLT_1995 = s("Holt et al., 1995 · Eur J Clin Nutr · PMID 7498104", "https://pubmed.ncbi.nlm.nih.gov/7498104/");
export const MURAKI_2013 = s("Muraki et al., 2013 · BMJ · DOI 10.1136/bmj.f5001 · PMID 23990623", "https://pubmed.ncbi.nlm.nih.gov/23990623/");
export const SCHOENFELD_2015 = s("Schoenfeld, Aragon y Krieger, 2015 · Nutr Rev · DOI 10.1093/nutrit/nuu017 · PMID 26024494", "https://pubmed.ncbi.nlm.nih.gov/26024494/");
export const VISPUTE_2011 = s("Vispute et al., 2011 · J Strength Cond Res · DOI 10.1519/JSC.0b013e3181fb4a46 · PMID 21804427", "https://pubmed.ncbi.nlm.nih.gov/21804427/");
export const SAWKA_2007 = s("Sawka et al., 2007 · Med Sci Sports Exerc (ACSM) · DOI 10.1249/mss.0b013e31802ca597 · PMID 17277604", "https://pubmed.ncbi.nlm.nih.gov/17277604/");
export const KLEIN_2015 = s("Klein y Kiat, 2015 · J Hum Nutr Diet · DOI 10.1111/jhn.12286 · PMID 25522674", "https://pubmed.ncbi.nlm.nih.gov/25522674/");
export const DAMAS_2016 = s("Damas et al., 2016 · J Physiol · DOI 10.1113/JP272472 · PMID 27219125", "https://pubmed.ncbi.nlm.nih.gov/27219125/");
export const MAUGHAN_2018 = s("Maughan et al., 2018 · Br J Sports Med (COI) · DOI 10.1136/bjsports-2018-099027", "https://bjsm.bmj.com/content/52/7/439");
export const KERKSICK_2018 = s("Kerksick et al., 2018 · J Int Soc Sports Nutr · DOI 10.1186/s12970-018-0242-y", "https://pmc.ncbi.nlm.nih.gov/articles/PMC6090881/");
export const HELMS_2014 = s("Helms, Aragon y Fitschen, 2014 · J Int Soc Sports Nutr · DOI 10.1186/1550-2783-11-20 · PMID 24864135", "https://pubmed.ncbi.nlm.nih.gov/24864135/");
export const HU_2012 = s("Hu et al., 2012 · BMJ · DOI 10.1136/bmj.e1454 · PMID 22422870", "https://pubmed.ncbi.nlm.nih.gov/22422870/");
export const RUDDICK_2022 = s("Ruddick-Collins et al., 2022 · Cell Metab · DOI 10.1016/j.cmet.2022.08.001 · PMID 36087576", "https://pubmed.ncbi.nlm.nih.gov/36087576/");
export const VUJOVIC_2022 = s("Vujović et al., 2022 · Cell Metab · DOI 10.1016/j.cmet.2022.09.007 · PMID 36198293", "https://pubmed.ncbi.nlm.nih.gov/36198293/");
export const ROBERTS_2020 = s("Roberts, Nuckols y Krieger, 2020 · J Strength Cond Res · DOI 10.1519/JSC.0000000000003521 · PMID 32218059", "https://pubmed.ncbi.nlm.nih.gov/32218059/");
