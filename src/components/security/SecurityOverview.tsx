"use client";

import React from "react";
import AuditReportGate from "./AuditReportGate";
import AttackChain from "./command/AttackChain";
import Hotspots from "./command/Hotspots";
import MlTriage from "./command/MlTriage";
import OwaspGrid from "./command/OwaspGrid";
import RiskHero from "./command/RiskHero";
import PipelineSteps from "./PipelineSteps";
import RefreshButton from "./RefreshButton";
import { ThreatActivityFeed } from "./ThreatActivityFeed";

/** Command center: one report fetch shared by every widget. */
export function SecurityOverview() {
  return (
    <AuditReportGate>
      {({ report, refresh, refreshing }) => (
        <div className="space-y-6">
          <div className="flex justify-end">
            <RefreshButton onClick={refresh} refreshing={refreshing} />
          </div>

          <RiskHero report={report} />
          <AttackChain report={report} />

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            <div className="xl:col-span-7">
              <OwaspGrid report={report} />
            </div>
            <div className="xl:col-span-5">
              <Hotspots report={report} />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            <div className="xl:col-span-7">
              <MlTriage report={report} />
            </div>
            <div className="xl:col-span-5">
              <ThreatActivityFeed report={report} />
            </div>
          </div>

          <PipelineSteps report={report} />
        </div>
      )}
    </AuditReportGate>
  );
}
