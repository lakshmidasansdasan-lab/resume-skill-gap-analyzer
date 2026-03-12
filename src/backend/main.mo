import Text "mo:core/Text";
import Runtime "mo:core/Runtime";
import Map "mo:core/Map";
import Array "mo:core/Array";
import Time "mo:core/Time";
import List "mo:core/List";
import Order "mo:core/Order";
import Int "mo:core/Int";
import Principal "mo:core/Principal";
import MixinAuthorization "authorization/MixinAuthorization";
import AccessControl "authorization/access-control";

actor {
  // Types
  public type SkillCategory = {
    name : Text;
    skills : [Text];
  };

  public type AnalysisRecord = {
    id : Text;
    timestamp : Time.Time;
    resumeSnippet : Text;
    jobTitle : Text;
    matchedSkills : [Text];
    missingSkills : [Text];
    employabilityScore : Nat;
    recommendations : [Text];
  };

  module AnalysisRecord {
    public func compareByTimestampFirst(record1 : AnalysisRecord, record2 : AnalysisRecord) : Order.Order {
      Int.compare(record2.timestamp, record1.timestamp);
    };
  };

  // Persistent skill taxonomy
  let skillTaxonomy : [SkillCategory] = [
    {
      name = "Programming Languages";
      skills = ["JavaScript", "Python", "Java", "C#", "C++", "TypeScript", "Ruby", "PHP", "Go", "Swift"];
    },
    {
      name = "Frameworks";
      skills = [
        "React",
        "Angular",
        "Vue.js",
        "Django",
        "Spring",
        "Laravel",
        "Rails",
        "Flutter",
        "ASP.NET",
      ];
    },
    {
      name = "Databases";
      skills = [
        "SQL",
        "MySQL",
        "PostgreSQL",
        "MongoDB",
        "Oracle",
        "Firebase",
        "Redis",
      ];
    },
    {
      name = "Cloud";
      skills = [
        "AWS",
        "Azure",
        "Google Cloud",
        "Docker",
        "Kubernetes",
        "DevOps",
      ];
    },
    {
      name = "Soft Skills";
      skills = [
        "Communication",
        "Teamwork",
        "Problem-Solving",
        "Analytical Thinking",
        "Adaptability",
      ];
    },
  ];

  // Storage for analysis records
  let userAnalysisRecords = Map.empty<Principal, List.List<AnalysisRecord>>();

  // Authorization state
  let accessControlState = AccessControl.initState();
  include MixinAuthorization(accessControlState);

  // Public methods
  public query ({ caller }) func getSkillTaxonomy() : async [SkillCategory] {
    skillTaxonomy;
  };

  public shared ({ caller }) func saveAnalysisRecord(record : AnalysisRecord) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can save analysis records");
    };

    let existingRecords = switch (userAnalysisRecords.get(caller)) {
      case (null) { List.empty<AnalysisRecord>() };
      case (?records) { records };
    };

    let newRecords = List.empty<AnalysisRecord>();
    newRecords.add(record);
    newRecords.addAll(existingRecords.values());

    userAnalysisRecords.add(caller, newRecords);
  };

  public query ({ caller }) func getAnalysisRecords() : async [AnalysisRecord] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can fetch analysis records");
    };

    switch (userAnalysisRecords.get(caller)) {
      case (null) { [] };
      case (?records) {
        records.toArray().sort(AnalysisRecord.compareByTimestampFirst);
      };
    };
  };

  public shared ({ caller }) func deleteAnalysisRecord(recordId : Text) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can delete analysis records");
    };

    switch (userAnalysisRecords.get(caller)) {
      case (null) { Runtime.trap("No records found for user") };
      case (?records) {
        let filteredRecords = records.filter(func(record) { record.id != recordId });
        userAnalysisRecords.add(caller, filteredRecords);
      };
    };
  };
};
