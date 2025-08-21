class BasicInfo {
  final String name;
  final String gender;
  final String? birthDate; // YYYY-MM
  final String? aboBloodType; // A/B/AB/O/未知
  final String? rhBloodType; // Rh阳/Rh阴/未知

  BasicInfo({
    required this.name,
    required this.gender,
    this.birthDate,
    this.aboBloodType,
    this.rhBloodType,
  });

  factory BasicInfo.fromJson(Map<String, dynamic> json) => BasicInfo(
        name: json['name'] ?? '',
        gender: json['gender'] ?? '未知',
        birthDate: json['birthDate'],
        aboBloodType: json['aboBloodType'],
        rhBloodType: json['rhBloodType'],
      );

  Map<String, dynamic> toJson() => {
        'name': name,
        'gender': gender,
        'birthDate': birthDate,
        'aboBloodType': aboBloodType,
        'rhBloodType': rhBloodType,
      }..removeWhere((k, v) => v == null);
}

class HistoryInfo {
  final List<String> diagnoses;
  final List<String> allergies;
  final List<String> surgeries;

  HistoryInfo({
    this.diagnoses = const [],
    this.allergies = const [],
    this.surgeries = const [],
  });

  factory HistoryInfo.fromJson(Map<String, dynamic> json) => HistoryInfo(
        diagnoses: (json['diagnoses'] as List?)?.cast<String>() ?? [],
        allergies: (json['allergies'] as List?)?.cast<String>() ?? [],
        surgeries: (json['surgeries'] as List?)?.cast<String>() ?? [],
      );

  Map<String, dynamic> toJson() => {
        'diagnoses': diagnoses,
        'allergies': allergies,
        'surgeries': surgeries,
      };
}

class Medication {
  final String name;
  final String dosage;
  final String frequency;
  final String timing; // 如 早/晚/qd

  Medication({
    required this.name,
    required this.dosage,
    required this.frequency,
    required this.timing,
  });

  factory Medication.fromJson(Map<String, dynamic> json) => Medication(
        name: json['name'] ?? '',
        dosage: json['dosage'] ?? '',
        frequency: json['frequency'] ?? '',
        timing: json['timing'] ?? '',
      );

  Map<String, dynamic> toJson() => {
        'name': name,
        'dosage': dosage,
        'frequency': frequency,
        'timing': timing,
      };
}

class VitalSigns {
  final double? height; // cm
  final double? weight; // kg
  final int? bpSystolic;
  final int? bpDiastolic;
  final int? heartRate;

  const VitalSigns({
    this.height,
    this.weight,
    this.bpSystolic,
    this.bpDiastolic,
    this.heartRate,
  });

  factory VitalSigns.fromJson(Map<String, dynamic> json) => VitalSigns(
        height: (json['height'] as num?)?.toDouble(),
        weight: (json['weight'] as num?)?.toDouble(),
        bpSystolic: json['bpSystolic'] as int?,
        bpDiastolic: json['bpDiastolic'] as int?,
        heartRate: json['heartRate'] as int?,
      );

  Map<String, dynamic> toJson() => {
        'height': height,
        'weight': weight,
        'bpSystolic': bpSystolic,
        'bpDiastolic': bpDiastolic,
        'heartRate': heartRate,
      }..removeWhere((k, v) => v == null);
}

class ContactInfo {
  final String name;
  final String relation;
  final String phone;

  ContactInfo({
    required this.name,
    required this.relation,
    required this.phone,
  });

  factory ContactInfo.fromJson(Map<String, dynamic> json) => ContactInfo(
        name: json['name'] ?? '',
        relation: json['relation'] ?? '',
        phone: json['phone'] ?? '',
      );

  Map<String, dynamic> toJson() => {
        'name': name,
        'relation': relation,
        'phone': phone,
      };
}

class Contacts {
  final ContactInfo? primary;
  final List<ContactInfo> others;

  Contacts({
    this.primary,
    this.others = const [],
  });

  factory Contacts.fromJson(Map<String, dynamic> json) => Contacts(
        primary:
            json['primary'] != null ? ContactInfo.fromJson(json['primary']) : null,
        others: (json['others'] as List?)
                ?.map((e) => ContactInfo.fromJson(e))
                .toList() ??
            [],
      );

  Map<String, dynamic> toJson() => {
        'primary': primary?.toJson(),
        'others': others.map((e) => e.toJson()).toList(),
      }..removeWhere((k, v) => v == null);
}

class MedicalInfo {
  final BasicInfo basicInfo;
  final HistoryInfo history;
  final List<Medication> medications;
  final VitalSigns vitals;
  final Contacts contacts;

  MedicalInfo({
    required this.basicInfo,
    required this.history,
    required this.medications,
    required this.vitals,
    required this.contacts,
  });

  factory MedicalInfo.fromJson(Map<String, dynamic> json) => MedicalInfo(
        basicInfo: BasicInfo.fromJson(json['basicInfo'] ?? {}),
        history: HistoryInfo.fromJson(json['history'] ?? {}),
        medications: (json['medications'] as List?)
                ?.map((e) => Medication.fromJson(e))
                .toList() ??
            [],
        vitals: VitalSigns.fromJson(json['vitals'] ?? {}),
        contacts: Contacts.fromJson(json['contacts'] ?? {}),
      );

  Map<String, dynamic> toJson() => {
        'basicInfo': basicInfo.toJson(),
        'history': history.toJson(),
        'medications': medications.map((e) => e.toJson()).toList(),
        'vitals': vitals.toJson(),
        'contacts': contacts.toJson(),
      };
}

