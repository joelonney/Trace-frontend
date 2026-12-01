import { useEffect, useState } from 'react'
import { getEvidence } from '../../api/evidence'
import { PageHeader } from '../../components/common/PageHeader'
import { Card } from '../../components/common/Card'
import { EvidenceTable } from '../../components/evidence/EvidenceTable'
import { Alert } from '../../components/common/Alert'
import { errorMessage } from '../../utils/errors'

export const CustodyIndex = () => {
  const [evidenceItems, setEvidenceItems] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState(null)

  useEffect(() => {
    getEvidence()
      .then(setEvidenceItems)
      .catch((err) => setLoadError(errorMessage(err)))
      .finally(() => setIsLoading(false))
  }, [])

  return (
    <div>
      <PageHeader
        title="Chain of Custody"
        description="Select an evidence item to view its full custody chain."
      />
      {loadError && (
        <div className="mb-4">
          <Alert variant="danger">Could not load evidence: {loadError}</Alert>
        </div>
      )}
      <Card>
        <EvidenceTable
          evidenceItems={evidenceItems}
          isLoading={isLoading}
          getRowLink={(row) => `/custody/${row.id}`}
        />
      </Card>
    </div>
  )
}
