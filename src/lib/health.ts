/**
 * What nmea reports to the system health of admin (message `getHealth`, `common.supportedMessages.health`): only what
 * the adapter alone knows. A finding is a condition, not an event: it is reported as long as it is true, and admin
 * drops it when it is no longer reported.
 *
 * Not reported here, because admin sees it itself: no connection to the bus (`info.connection`), and states of the
 * settings that do not exist (it checks the answer to `getStateUsages`).
 */
import type { NmeaConfig, SubstituteType } from '../types';
import { type AnchorAlarm, type LatLon, parseLatLon } from './anchorAlarm';
import { haversine } from './anchorTracker';
import { type SourceProblem, SUBSTITUTE_NAMES, type Substitutes, type Substitution, WIND_TYPES } from './substitutes';

type Texts = Record<ioBroker.Languages, string>;

// The contract of admin. The published @iobroker/types may not have it yet, so it is repeated here.

/** One finding, as admin wants it */
export interface HealthFinding {
    /** The kind of finding; findings of one kind are shown together */
    check: string;
    /** error: something does not work, warning: it works badly */
    severity: 'error' | 'warning' | 'info';
    lens?: 'running' | 'config' | 'devices' | 'security' | 'recovery' | 'tidy';
    /** What it is about; two findings of one kind need different subjects */
    subject?: string;
    title: Texts;
    message: Texts;
    /** Where it is repaired; the settings of the instance if not set */
    link?: string;
}

/** What the adapter knows, see {@link healthFindings} */
export interface HealthInput {
    /** The state that gives the position of the boat to the anchor alarm; `null` if it is the position of the bus */
    auxPosition: {
        id: string;
        value: unknown;
        /** The position of the bus, if it is known now */
        nmea: LatLon | null;
    } | null;
    /** The instance that sends the anchor alarm cannot do it; `null` if it can or none is set */
    notification: { instance: string; problem: 'missing' | 'disabled' } | null;
    /** The tanks whose level comes in liters, but without a capacity to calculate the percent of the bus from */
    tanksWithoutCapacity: string[];
    /** The values that the bus does not deliver although it did before, and what replaces them */
    failedSensors: { type: SubstituteType; source: string; since: number }[];
    /** The sources of the substitute values that could not help */
    badSources: { type: SubstituteType; oid: string; problem: SourceProblem; value: unknown; unit: string }[];
}

/** Both positions are on the same boat: more than this apart (m), one of them is wrong. A late value is not so far off */
const MAX_DISTANCE_M = 1000;

/** The position of the bus counts so long, ms: it comes every second */
const NMEA_POSITION_VALID_MS = 120_000;

/** A sensor is reported after such a pause, ms: a short one is no failure */
const SENSOR_GRACE_MS = 60_000;

/** Values are cut to this length in the texts */
const MAX_VALUE = 60;

/** admin takes no more from an instance */
const MAX_FINDINGS = 20;

const LITERS = ['l', 'liter', 'liters', 'litre', 'litres'];

const TEXTS = {
    positionTitle: {
        en: 'Positions that the anchor alarm cannot use',
        de: 'Positionen, die der Ankeralarm nicht verwenden kann',
        ru: 'Позиции, которые якорная сигнализация не может использовать',
        pt: 'Posições que o alarme de âncora não pode usar',
        nl: 'Posities die het ankeralarm niet kan gebruiken',
        fr: "Positions que l'alarme d'ancre ne peut pas utiliser",
        it: "Posizioni che l'allarme ancora non può usare",
        es: 'Posiciones que la alarma de ancla no puede usar',
        pl: 'Pozycje, których alarm kotwicy nie może użyć',
        uk: 'Позиції, які якірна сигналізація не може використати',
        'zh-cn': '锚泊警报无法使用的位置',
    },
    positionUnreadable: {
        en: 'The auxiliary position {id} contains no position (value: {value}). The anchor alarm needs "latitude;longitude", otherwise it does not know where the boat is and cannot warn.',
        de: 'Die Hilfsposition {id} enthält keine Position (Wert: {value}). Der Ankeralarm braucht "Breite;Länge", sonst weiß er nicht, wo das Boot ist, und kann nicht warnen.',
        ru: 'Вспомогательная позиция {id} не содержит координат (значение: {value}). Якорной сигнализации нужны «широта;долгота», иначе она не знает, где находится судно, и не может предупредить.',
        pt: 'A posição auxiliar {id} não contém nenhuma posição (valor: {value}). O alarme de âncora precisa de "latitude;longitude", caso contrário não sabe onde está o barco e não pode avisar.',
        nl: 'De hulppositie {id} bevat geen positie (waarde: {value}). Het ankeralarm heeft "breedtegraad;lengtegraad" nodig, anders weet het niet waar de boot is en kan het niet waarschuwen.',
        fr: "La position auxiliaire {id} ne contient aucune position (valeur : {value}). L'alarme d'ancre a besoin de « latitude;longitude », sinon elle ne sait pas où se trouve le bateau et ne peut pas avertir.",
        it: 'La posizione ausiliaria {id} non contiene alcuna posizione (valore: {value}). L\'allarme ancora ha bisogno di "latitudine;longitudine", altrimenti non sa dove si trova la barca e non può avvisare.',
        es: 'La posición auxiliar {id} no contiene ninguna posición (valor: {value}). La alarma de ancla necesita "latitud;longitud"; de lo contrario no sabe dónde está el barco y no puede avisar.',
        pl: 'Pozycja pomocnicza {id} nie zawiera pozycji (wartość: {value}). Alarm kotwicy potrzebuje „szerokość;długość”, w przeciwnym razie nie wie, gdzie jest łódź, i nie może ostrzec.',
        uk: 'Допоміжна позиція {id} не містить координат (значення: {value}). Якірній сигналізації потрібні «широта;довгота», інакше вона не знає, де судно, і не може попередити.',
        'zh-cn':
            '辅助位置 {id} 不包含位置（值：{value}）。锚泊警报需要“纬度;经度”，否则无法得知船只所在位置，也就无法报警。',
    },
    positionSwapped: {
        en: 'The auxiliary position {id} gives "longitude;latitude", but the anchor alarm reads "latitude;longitude" and so calculates with a wrong place. Choose a state that gives the latitude first.',
        de: 'Die Hilfsposition {id} liefert "Länge;Breite", der Ankeralarm liest aber "Breite;Länge" und rechnet deshalb mit einem falschen Ort. Wählen Sie einen Datenpunkt, der die Breite zuerst liefert.',
        ru: 'Вспомогательная позиция {id} выдаёт «долгота;широта», а якорная сигнализация читает «широта;долгота» и поэтому считает с неверным местом. Выберите точку данных, в которой сначала идёт широта.',
        pt: 'A posição auxiliar {id} fornece "longitude;latitude", mas o alarme de âncora lê "latitude;longitude" e por isso calcula com um local errado. Escolha um estado que forneça primeiro a latitude.',
        nl: 'De hulppositie {id} levert "lengtegraad;breedtegraad", maar het ankeralarm leest "breedtegraad;lengtegraad" en rekent daardoor met een verkeerde plaats. Kies een datapunt dat eerst de breedtegraad levert.',
        fr: "La position auxiliaire {id} fournit « longitude;latitude », mais l'alarme d'ancre lit « latitude;longitude » et calcule donc avec un lieu erroné. Choisissez un état qui fournit d'abord la latitude.",
        it: 'La posizione ausiliaria {id} fornisce "longitudine;latitudine", ma l\'allarme ancora legge "latitudine;longitudine" e quindi calcola con un luogo sbagliato. Scegliete uno stato che fornisca prima la latitudine.',
        es: 'La posición auxiliar {id} entrega "longitud;latitud", pero la alarma de ancla lee "latitud;longitud" y por eso calcula con un lugar equivocado. Elija un estado que entregue primero la latitud.',
        pl: 'Pozycja pomocnicza {id} podaje „długość;szerokość”, a alarm kotwicy czyta „szerokość;długość” i dlatego liczy z błędnym miejscem. Wybierz stan, który najpierw podaje szerokość.',
        uk: 'Допоміжна позиція {id} видає «довгота;широта», а якірна сигналізація читає «широта;довгота» і тому рахує з хибним місцем. Виберіть точку даних, у якій спочатку йде широта.',
        'zh-cn':
            '辅助位置 {id} 提供的是“经度;纬度”，而锚泊警报读取的是“纬度;经度”，因此使用了错误的位置进行计算。请选择先给出纬度的状态。',
    },
    positionFar: {
        en: 'The auxiliary position {id} is {distance} km away from the position on the NMEA bus. One of the two is wrong, and the anchor alarm uses the auxiliary position.',
        de: 'Die Hilfsposition {id} liegt {distance} km neben der Position auf dem NMEA-Bus. Eine der beiden ist falsch, und der Ankeralarm verwendet die Hilfsposition.',
        ru: 'Вспомогательная позиция {id} отстоит на {distance} км от позиции на шине NMEA. Одна из них неверна, а якорная сигнализация использует вспомогательную.',
        pt: 'A posição auxiliar {id} está a {distance} km da posição no barramento NMEA. Uma das duas está errada, e o alarme de âncora usa a posição auxiliar.',
        nl: 'De hulppositie {id} ligt {distance} km van de positie op de NMEA-bus. Een van beide is fout, en het ankeralarm gebruikt de hulppositie.',
        fr: "La position auxiliaire {id} est à {distance} km de la position sur le bus NMEA. L'une des deux est fausse, et l'alarme d'ancre utilise la position auxiliaire.",
        it: "La posizione ausiliaria {id} dista {distance} km dalla posizione sul bus NMEA. Una delle due è sbagliata, e l'allarme ancora usa la posizione ausiliaria.",
        es: 'La posición auxiliar {id} está a {distance} km de la posición en el bus NMEA. Una de las dos es errónea, y la alarma de ancla usa la posición auxiliar.',
        pl: 'Pozycja pomocnicza {id} jest oddalona o {distance} km od pozycji na magistrali NMEA. Jedna z nich jest błędna, a alarm kotwicy używa pozycji pomocniczej.',
        uk: 'Допоміжна позиція {id} віддалена на {distance} км від позиції на шині NMEA. Одна з них хибна, а якірна сигналізація використовує допоміжну.',
        'zh-cn': '辅助位置 {id} 与 NMEA 总线上的位置相距 {distance} 公里。两者之一有误，而锚泊警报使用的是辅助位置。',
    },
    notificationTitle: {
        en: 'Anchor alarms that nobody receives',
        de: 'Ankeralarme, die niemand erhält',
        ru: 'Якорная сигнализация, о которой никто не узнает',
        pt: 'Alarmes de âncora que ninguém recebe',
        nl: 'Ankeralarmen die niemand ontvangt',
        fr: "Alarmes d'ancre que personne ne reçoit",
        it: 'Allarmi ancora che nessuno riceve',
        es: 'Alarmas de ancla que nadie recibe',
        pl: 'Alarmy kotwicy, których nikt nie otrzymuje',
        uk: 'Якірна сигналізація, про яку ніхто не дізнається',
        'zh-cn': '无人接收的锚泊警报',
    },
    notificationMissing: {
        en: 'The anchor alarm is to be sent with {instance}, but this instance does not exist. Choose another one in the instance settings.',
        de: 'Der Ankeralarm soll mit {instance} gesendet werden, aber diese Instanz gibt es nicht. Wählen Sie in den Instanzeinstellungen eine andere.',
        ru: 'Якорная сигнализация должна отправляться через {instance}, но такого экземпляра нет. Выберите другой в настройках экземпляра.',
        pt: 'O alarme de âncora deve ser enviado com {instance}, mas esta instância não existe. Escolha outra nas definições da instância.',
        nl: 'Het ankeralarm moet met {instance} worden verzonden, maar deze instantie bestaat niet. Kies een andere in de instellingen van de instantie.',
        fr: "L'alarme d'ancre doit être envoyée avec {instance}, mais cette instance n'existe pas. Choisissez-en une autre dans les paramètres de l'instance.",
        it: "L'allarme ancora deve essere inviato con {instance}, ma questa istanza non esiste. Sceglietene un'altra nelle impostazioni dell'istanza.",
        es: 'La alarma de ancla debe enviarse con {instance}, pero esta instancia no existe. Elija otra en la configuración de la instancia.',
        pl: 'Alarm kotwicy ma być wysyłany przez {instance}, ale ta instancja nie istnieje. Wybierz inną w ustawieniach instancji.',
        uk: 'Якірна сигналізація має надсилатися через {instance}, але такого екземпляра немає. Виберіть інший у налаштуваннях екземпляра.',
        'zh-cn': '锚泊警报应通过 {instance} 发送，但该实例不存在。请在实例设置中选择其他实例。',
    },
    notificationDisabled: {
        en: 'The anchor alarm is to be sent with {instance}, but this instance is switched off. Switch it on or choose another one in the instance settings.',
        de: 'Der Ankeralarm soll mit {instance} gesendet werden, aber diese Instanz ist ausgeschaltet. Schalten Sie sie ein oder wählen Sie in den Instanzeinstellungen eine andere.',
        ru: 'Якорная сигнализация должна отправляться через {instance}, но этот экземпляр выключен. Включите его или выберите другой в настройках экземпляра.',
        pt: 'O alarme de âncora deve ser enviado com {instance}, mas esta instância está desligada. Ligue-a ou escolha outra nas definições da instância.',
        nl: 'Het ankeralarm moet met {instance} worden verzonden, maar deze instantie is uitgeschakeld. Schakel haar in of kies een andere in de instellingen van de instantie.',
        fr: "L'alarme d'ancre doit être envoyée avec {instance}, mais cette instance est désactivée. Activez-la ou choisissez-en une autre dans les paramètres de l'instance.",
        it: "L'allarme ancora deve essere inviato con {instance}, ma questa istanza è disattivata. Attivatela o sceglietene un'altra nelle impostazioni dell'istanza.",
        es: 'La alarma de ancla debe enviarse con {instance}, pero esta instancia está desactivada. Actívela o elija otra en la configuración de la instancia.',
        pl: 'Alarm kotwicy ma być wysyłany przez {instance}, ale ta instancja jest wyłączona. Włącz ją lub wybierz inną w ustawieniach instancji.',
        uk: 'Якірна сигналізація має надсилатися через {instance}, але цей екземпляр вимкнено. Увімкніть його або виберіть інший у налаштуваннях екземпляра.',
        'zh-cn': '锚泊警报应通过 {instance} 发送，但该实例已停用。请启用它，或在实例设置中选择其他实例。',
    },
    tankTitle: {
        en: 'Tanks without a capacity',
        de: 'Tanks ohne Fassungsvermögen',
        ru: 'Баки без указанной вместимости',
        pt: 'Tanques sem capacidade',
        nl: 'Tanks zonder inhoud',
        fr: 'Réservoirs sans capacité',
        it: 'Serbatoi senza capacità',
        es: 'Depósitos sin capacidad',
        pl: 'Zbiorniki bez pojemności',
        uk: 'Баки без зазначеної місткості',
        'zh-cn': '未设置容量的液舱',
    },
    tank: {
        en: 'The tank level {id} comes in liters, but the capacity of the tank is not set in the simulation. The NMEA bus needs percent, so the level sent there is wrong.',
        de: 'Der Tankinhalt {id} kommt in Litern, aber in der Simulation fehlt das Fassungsvermögen des Tanks. Der NMEA-Bus braucht Prozent, deshalb wird dort ein falscher Füllstand gesendet.',
        ru: 'Уровень бака {id} приходит в литрах, но в имитации не указана вместимость бака. Шине NMEA нужны проценты, поэтому туда отправляется неверный уровень.',
        pt: 'O nível do tanque {id} vem em litros, mas falta a capacidade do tanque na simulação. O barramento NMEA precisa de percentagem, por isso o nível enviado está errado.',
        nl: 'Het tankniveau {id} komt in liters, maar in de simulatie ontbreekt de inhoud van de tank. De NMEA-bus heeft procenten nodig, daarom wordt daar een verkeerd niveau verzonden.',
        fr: 'Le niveau du réservoir {id} est fourni en litres, mais la capacité du réservoir manque dans la simulation. Le bus NMEA attend un pourcentage, le niveau envoyé est donc faux.',
        it: 'Il livello del serbatoio {id} arriva in litri, ma nella simulazione manca la capacità del serbatoio. Il bus NMEA richiede la percentuale, quindi il livello inviato è sbagliato.',
        es: 'El nivel del depósito {id} llega en litros, pero en la simulación falta la capacidad del depósito. El bus NMEA necesita un porcentaje, por eso el nivel enviado es erróneo.',
        pl: 'Poziom zbiornika {id} jest podawany w litrach, ale w symulacji brakuje pojemności zbiornika. Magistrala NMEA potrzebuje procentów, dlatego wysyłany poziom jest błędny.',
        uk: 'Рівень бака {id} надходить у літрах, але в імітації не вказано місткість бака. Шині NMEA потрібні відсотки, тому туди надсилається хибний рівень.',
        'zh-cn': '液舱液位 {id} 以升为单位，但模拟设置中未填写液舱容量。NMEA 总线需要百分比，因此发送的液位有误。',
    },
    sensorTitle: {
        en: 'Sensors that deliver nothing',
        de: 'Sensoren, die nichts mehr liefern',
        ru: 'Датчики, от которых нет данных',
        pt: 'Sensores que não fornecem nada',
        nl: 'Sensoren die niets meer leveren',
        fr: 'Capteurs qui ne fournissent plus rien',
        it: 'Sensori che non forniscono più nulla',
        es: 'Sensores que ya no entregan nada',
        pl: 'Czujniki, które nic nie dostarczają',
        uk: 'Датчики, від яких немає даних',
        'zh-cn': '不再提供数据的传感器',
    },
    sensor: {
        en: 'Since {time}, the NMEA bus no longer delivers the value "{name}". It is replaced by {source}. Check the sensor and its cable.',
        de: 'Seit {time} liefert der NMEA-Bus den Wert "{name}" nicht mehr. Er wird durch {source} ersetzt. Prüfen Sie den Sensor und sein Kabel.',
        ru: 'С {time} шина NMEA больше не передаёт значение «{name}». Вместо него используется {source}. Проверьте датчик и его кабель.',
        pt: 'Desde {time}, o barramento NMEA já não fornece o valor "{name}". É substituído por {source}. Verifique o sensor e o respetivo cabo.',
        nl: 'Sinds {time} levert de NMEA-bus de waarde "{name}" niet meer. Ze wordt vervangen door {source}. Controleer de sensor en de kabel ervan.',
        fr: 'Depuis {time}, le bus NMEA ne fournit plus la valeur « {name} ». Elle est remplacée par {source}. Vérifiez le capteur et son câble.',
        it: 'Dal {time} il bus NMEA non fornisce più il valore "{name}". Viene sostituito da {source}. Controllate il sensore e il suo cavo.',
        es: 'Desde {time}, el bus NMEA ya no entrega el valor "{name}". Se sustituye por {source}. Compruebe el sensor y su cable.',
        pl: 'Od {time} magistrala NMEA nie dostarcza już wartości „{name}”. Zastępuje ją {source}. Sprawdź czujnik i jego kabel.',
        uk: 'З {time} шина NMEA більше не передає значення «{name}». Замість нього використовується {source}. Перевірте датчик і його кабель.',
        'zh-cn': '自 {time} 起，NMEA 总线不再提供“{name}”的值，现由 {source} 代替。请检查传感器及其线缆。',
    },
    pilotHeading: {
        en: 'the compass of the autopilot',
        de: 'den Kompass des Autopiloten',
        ru: 'компас автопилота',
        pt: 'a bússola do piloto automático',
        nl: 'het kompas van de stuurautomaat',
        fr: 'le compas du pilote automatique',
        it: 'la bussola del pilota automatico',
        es: 'el compás del piloto automático',
        pl: 'kompas autopilota',
        uk: 'компас автопілота',
        'zh-cn': '自动舵罗盘',
    },
    sourceTitle: {
        en: 'Substitute values that cannot be used',
        de: 'Ersatzwerte, die nicht verwendet werden können',
        ru: 'Замещающие значения, которые нельзя использовать',
        pt: 'Valores de substituição que não podem ser usados',
        nl: 'Vervangende waarden die niet bruikbaar zijn',
        fr: 'Valeurs de remplacement inutilisables',
        it: 'Valori sostitutivi non utilizzabili',
        es: 'Valores de sustitución que no se pueden usar',
        pl: 'Wartości zastępcze, których nie można użyć',
        uk: 'Замісні значення, які не можна використати',
        'zh-cn': '无法使用的替代值',
    },
    sourceValue: {
        en: '{id} is to replace the value "{name}" if the sensor fails, but it gives no usable value (value: {value}).',
        de: '{id} soll den Wert "{name}" ersetzen, wenn der Sensor ausfällt, liefert aber keinen brauchbaren Wert (Wert: {value}).',
        ru: '{id} должен заменить значение «{name}» при отказе датчика, но не даёт пригодного значения (значение: {value}).',
        pt: '{id} deve substituir o valor "{name}" se o sensor falhar, mas não fornece um valor utilizável (valor: {value}).',
        nl: '{id} moet de waarde "{name}" vervangen als de sensor uitvalt, maar levert geen bruikbare waarde (waarde: {value}).',
        fr: '{id} doit remplacer la valeur « {name} » si le capteur tombe en panne, mais ne fournit aucune valeur utilisable (valeur : {value}).',
        it: '{id} deve sostituire il valore "{name}" se il sensore si guasta, ma non fornisce un valore utilizzabile (valore: {value}).',
        es: '{id} debe sustituir el valor "{name}" si falla el sensor, pero no entrega un valor utilizable (valor: {value}).',
        pl: '{id} ma zastąpić wartość „{name}” w razie awarii czujnika, ale nie podaje użytecznej wartości (wartość: {value}).',
        uk: '{id} має замінити значення «{name}» у разі відмови датчика, але не дає придатного значення (значення: {value}).',
        'zh-cn': '传感器故障时应由 {id} 代替“{name}”，但它没有提供可用的值（值：{value}）。',
    },
    sourceUnit: {
        en: '{id} is to replace the value "{name}" if the sensor fails, but its unit ({value}) is no known unit of speed. Choose the unit in the settings of the substitute values.',
        de: '{id} soll den Wert "{name}" ersetzen, wenn der Sensor ausfällt, aber seine Einheit ({value}) ist keine bekannte Einheit der Geschwindigkeit. Wählen Sie die Einheit in den Einstellungen der Ersatzwerte.',
        ru: '{id} должен заменить значение «{name}» при отказе датчика, но его единица ({value}) не является известной единицей скорости. Выберите единицу в настройках замещающих значений.',
        pt: '{id} deve substituir o valor "{name}" se o sensor falhar, mas a sua unidade ({value}) não é uma unidade de velocidade conhecida. Escolha a unidade nas definições dos valores de substituição.',
        nl: '{id} moet de waarde "{name}" vervangen als de sensor uitvalt, maar de eenheid ervan ({value}) is geen bekende eenheid van snelheid. Kies de eenheid in de instellingen van de vervangende waarden.',
        fr: "{id} doit remplacer la valeur « {name} » si le capteur tombe en panne, mais son unité ({value}) n'est pas une unité de vitesse connue. Choisissez l'unité dans les paramètres des valeurs de remplacement.",
        it: '{id} deve sostituire il valore "{name}" se il sensore si guasta, ma la sua unità ({value}) non è un\'unità di velocità nota. Scegliete l\'unità nelle impostazioni dei valori sostitutivi.',
        es: '{id} debe sustituir el valor "{name}" si falla el sensor, pero su unidad ({value}) no es una unidad de velocidad conocida. Elija la unidad en la configuración de los valores de sustitución.',
        pl: '{id} ma zastąpić wartość „{name}” w razie awarii czujnika, ale jego jednostka ({value}) nie jest znaną jednostką prędkości. Wybierz jednostkę w ustawieniach wartości zastępczych.',
        uk: '{id} має замінити значення «{name}» у разі відмови датчика, але його одиниця ({value}) не є відомою одиницею швидкості. Виберіть одиницю в налаштуваннях замісних значень.',
        'zh-cn':
            '传感器故障时应由 {id} 代替“{name}”，但其单位（{value}）不是已知的速度单位。请在替代值设置中选择单位。',
    },
    sourceOld: {
        en: '{id} is to replace the value "{name}" if the sensor fails, but it was not updated for more than a day.',
        de: '{id} soll den Wert "{name}" ersetzen, wenn der Sensor ausfällt, wurde aber seit mehr als einem Tag nicht aktualisiert.',
        ru: '{id} должен заменить значение «{name}» при отказе датчика, но не обновлялся более суток.',
        pt: '{id} deve substituir o valor "{name}" se o sensor falhar, mas não é atualizado há mais de um dia.',
        nl: '{id} moet de waarde "{name}" vervangen als de sensor uitvalt, maar is al meer dan een dag niet bijgewerkt.',
        fr: "{id} doit remplacer la valeur « {name} » si le capteur tombe en panne, mais n'a pas été actualisé depuis plus d'un jour.",
        it: '{id} deve sostituire il valore "{name}" se il sensore si guasta, ma non viene aggiornato da più di un giorno.',
        es: '{id} debe sustituir el valor "{name}" si falla el sensor, pero no se actualiza desde hace más de un día.',
        pl: '{id} ma zastąpić wartość „{name}” w razie awarii czujnika, ale nie był aktualizowany od ponad doby.',
        uk: '{id} має замінити значення «{name}» у разі відмови датчика, але не оновлювався понад добу.',
        'zh-cn': '传感器故障时应由 {id} 代替“{name}”，但它已超过一天没有更新。',
    },
    sourceFar: {
        en: '{id} is to replace the position if the GPS fails, but it is far away from the position on the NMEA bus (value: {value}). nmea reads "latitude;longitude".',
        de: '{id} soll die Position ersetzen, wenn das GPS ausfällt, liegt aber weit neben der Position auf dem NMEA-Bus (Wert: {value}). nmea liest "Breite;Länge".',
        ru: '{id} должен заменить позицию при отказе GPS, но находится далеко от позиции на шине NMEA (значение: {value}). nmea читает «широта;долгота».',
        pt: '{id} deve substituir a posição se o GPS falhar, mas está longe da posição no barramento NMEA (valor: {value}). O nmea lê "latitude;longitude".',
        nl: '{id} moet de positie vervangen als de gps uitvalt, maar ligt ver van de positie op de NMEA-bus (waarde: {value}). nmea leest "breedtegraad;lengtegraad".',
        fr: '{id} doit remplacer la position si le GPS tombe en panne, mais se trouve loin de la position sur le bus NMEA (valeur : {value}). nmea lit « latitude;longitude ».',
        it: '{id} deve sostituire la posizione se il GPS si guasta, ma è lontano dalla posizione sul bus NMEA (valore: {value}). nmea legge "latitudine;longitudine".',
        es: '{id} debe sustituir la posición si falla el GPS, pero está lejos de la posición en el bus NMEA (valor: {value}). nmea lee "latitud;longitud".',
        pl: '{id} ma zastąpić pozycję w razie awarii GPS, ale leży daleko od pozycji na magistrali NMEA (wartość: {value}). nmea czyta „szerokość;długość”.',
        uk: '{id} має замінити позицію у разі відмови GPS, але він далеко від позиції на шині NMEA (значення: {value}). nmea читає «широта;довгота».',
        'zh-cn':
            'GPS 故障时应由 {id} 代替位置，但它与 NMEA 总线上的位置相距很远（值：{value}）。nmea 读取的是“纬度;经度”。',
    },
} satisfies Record<string, Texts>;

/**
 * Whether a unit is liters
 *
 * @param unit `common.unit` of a state
 */
export function isLiters(unit: unknown): boolean {
    return typeof unit === 'string' && LITERS.includes(unit.trim().toLowerCase());
}

/** A distance as km in the language: with one decimal up to 100 km */
function formatKm(meters: number, lang: string): string {
    const km = meters / 1000;
    return km.toLocaleString(lang, { maximumFractionDigits: km < 100 ? 1 : 0 });
}

/** A time as date and time of the language, in the time zone of the system */
function formatTime(ts: number, lang: string): string {
    return new Date(ts).toLocaleString(lang, { dateStyle: 'short', timeStyle: 'short' });
}

function shorten(value: unknown): string {
    const text = typeof value === 'string' ? value.trim() : (JSON.stringify(value) ?? '');
    return text.length > MAX_VALUE ? `${text.substring(0, MAX_VALUE - 1)}…` : text || '""';
}

/**
 * A text in all languages with its placeholders filled in
 *
 * @param texts the text with placeholders like `{id}`
 * @param values the values; a function gives the value for a language
 */
function fill(texts: Texts, values: Record<string, string | ((lang: ioBroker.Languages) => string)>): Texts {
    const result: Partial<Texts> = {};
    for (const lang of Object.keys(texts) as ioBroker.Languages[]) {
        result[lang] = texts[lang].replace(/\{(\w+)\}/g, (match, name: string) => {
            const value = values[name];
            return typeof value === 'function' ? value(lang) : (value ?? match);
        });
    }
    return result as Texts;
}

/** Why the anchor alarm cannot use the auxiliary position; null if it can */
function getPositionProblem({ id, value, nmea }: NonNullable<HealthInput['auxPosition']>): Texts | null {
    const pos = parseLatLon(value);
    const distance = pos && nmea ? haversine(pos.lat, pos.lon, nmea.lat, nmea.lon) : 0;
    if (pos && nmea && distance > MAX_DISTANCE_M && haversine(pos.lon, pos.lat, nmea.lat, nmea.lon) <= MAX_DISTANCE_M) {
        return fill(TEXTS.positionSwapped, { id });
    }
    if (!pos || Math.abs(pos.lat) > 90 || Math.abs(pos.lon) > 180) {
        return fill(TEXTS.positionUnreadable, { id, value: shorten(value) });
    }
    return distance > MAX_DISTANCE_M
        ? fill(TEXTS.positionFar, { id, distance: lang => formatKm(distance, lang) })
        : null;
}

const SOURCE_TEXTS: Record<SourceProblem, Texts> = {
    value: TEXTS.sourceValue,
    unit: TEXTS.sourceUnit,
    old: TEXTS.sourceOld,
    far: TEXTS.sourceFar,
};

/** What replaces a value: a state, or the name of the value it is calculated from */
function getSourceName(source: string, lang: ioBroker.Languages): string {
    if (source === 'pilotHeading') {
        return TEXTS.pilotHeading[lang];
    }
    const names = (SUBSTITUTE_NAMES as Record<string, Texts | undefined>)[source];
    return names ? `"${names[lang]}"` : source;
}

/**
 * The findings of the instance now
 *
 * @param input what the adapter knows
 */
export function healthFindings(input: HealthInput): HealthFinding[] {
    const findings: HealthFinding[] = [];
    const positionProblem = input.auxPosition && getPositionProblem(input.auxPosition);
    if (input.auxPosition && positionProblem) {
        findings.push({
            check: 'anchorPosition',
            severity: 'error',
            lens: 'config',
            subject: input.auxPosition.id,
            title: TEXTS.positionTitle,
            message: positionProblem,
        });
    }
    if (input.notification) {
        const { instance, problem } = input.notification;
        findings.push({
            check: 'anchorNotification',
            severity: 'error',
            lens: 'config',
            subject: instance,
            title: TEXTS.notificationTitle,
            message: fill(problem === 'missing' ? TEXTS.notificationMissing : TEXTS.notificationDisabled, { instance }),
        });
    }
    // two rows may read the same state
    for (const id of new Set(input.tanksWithoutCapacity)) {
        findings.push({
            check: 'tankCapacity',
            severity: 'warning',
            lens: 'config',
            subject: id,
            title: TEXTS.tankTitle,
            message: fill(TEXTS.tank, { id }),
        });
    }
    for (const { type, source, since } of input.failedSensors) {
        findings.push({
            check: 'sensorFailed',
            severity: 'warning',
            lens: 'devices',
            subject: type,
            title: TEXTS.sensorTitle,
            message: fill(TEXTS.sensor, {
                name: lang => SUBSTITUTE_NAMES[type][lang],
                source: lang => getSourceName(source, lang),
                time: lang => formatTime(since, lang),
            }),
        });
    }
    for (const { type, oid, problem, value, unit } of input.badSources) {
        findings.push({
            check: 'substituteSource',
            severity: 'warning',
            lens: 'config',
            subject: `${oid} (${type})`,
            title: TEXTS.sourceTitle,
            message: fill(SOURCE_TEXTS[problem], {
                id: oid,
                name: lang => SUBSTITUTE_NAMES[type][lang],
                value: shorten(problem === 'unit' ? unit : value),
            }),
        });
    }
    return findings.slice(0, MAX_FINDINGS);
}

/** What {@link readHealthInput} needs of the adapter */
export type HealthSource = Pick<ioBroker.Adapter, 'getForeignObjectAsync' | 'getForeignStateAsync'>;

/** What the adapter knows without asking */
export interface HealthContext {
    /** The settings of the instance */
    config: Partial<Pick<NmeaConfig, 'simulate'>> & { simulationEnabled?: boolean };
    /** null while the adapter starts */
    anchorAlarm: Pick<AnchorAlarm, 'auxPositionStateId' | 'notificationInstance' | 'nmeaPosition'> | null;
    /** null if switched off */
    substitutes: Pick<Substitutes, 'getProblems'> | null;
    /** The values that the bus does not deliver now */
    substitutions: Substitution[];
}

/**
 * Reads what the findings depend on: the settings, the objects they name and the positions
 *
 * @param adapter the adapter
 * @param context what the adapter knows
 * @param now the current time, ms
 */
export async function readHealthInput(
    adapter: HealthSource,
    context: HealthContext,
    now: number = Date.now(),
): Promise<HealthInput> {
    const { config, anchorAlarm, substitutes, substitutions } = context;
    const input: HealthInput = {
        auxPosition: null,
        notification: null,
        tanksWithoutCapacity: [],
        failedSensors: [],
        badSources: substitutes?.getProblems(now) ?? [],
    };
    for (const { type, source, since, seen } of substitutions) {
        // a wind that is calculated from the other one belongs to the same sensor
        if (source && seen && now - since >= SENSOR_GRACE_MS && !WIND_TYPES.includes(source)) {
            input.failedSensors.push({ type, source, since });
        }
    }

    // a state that does not exist is reported by admin
    const auxId = anchorAlarm?.auxPositionStateId;
    if (auxId && (await adapter.getForeignObjectAsync(auxId))) {
        // reported as the position of the anchor alarm
        input.badSources = input.badSources.filter(({ oid }) => oid !== auxId);
        const nmea = anchorAlarm.nmeaPosition;
        input.auxPosition = {
            id: auxId,
            value: (await adapter.getForeignStateAsync(auxId))?.val ?? null,
            nmea: nmea && now - nmea.ts <= NMEA_POSITION_VALID_MS ? { lat: nmea.lat, lon: nmea.lon } : null,
        };
    }

    // an instance that is switched on but does not run is reported by admin
    const instance = anchorAlarm?.notificationInstance;
    if (instance) {
        const obj = await adapter.getForeignObjectAsync(`system.adapter.${instance}`);
        if (!obj) {
            input.notification = { instance, problem: 'missing' };
        } else if (!(obj.common as Partial<ioBroker.InstanceCommon>)?.enabled) {
            input.notification = { instance, problem: 'disabled' };
        }
    }

    if (config.simulationEnabled && Array.isArray(config.simulate)) {
        for (const sim of config.simulate) {
            if (sim?.type === 'tank' && sim.oid && !(Number(sim.capacity) > 0)) {
                const obj = await adapter.getForeignObjectAsync(sim.oid);
                if (isLiters((obj?.common as Partial<ioBroker.StateCommon> | undefined)?.unit)) {
                    input.tanksWithoutCapacity.push(sim.oid);
                }
            }
        }
    }
    return input;
}
