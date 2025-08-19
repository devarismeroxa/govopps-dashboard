import { useState, useEffect } from 'react'
import axios from 'axios'
import { format, parseISO, differenceInDays } from 'date-fns'
import { 
  Filter, 
  Calendar, 
  DollarSign, 
  Building2, 
  ExternalLink, 
  CheckCircle,
  Clock,
  AlertCircle,
  Search,
  RefreshCw,
  TrendingUp,
  X
} from 'lucide-react'

function App() {
  const [opportunities, setOpportunities] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [currentPage, setCurrentPage] = useState(1)
  const [totalOpportunities, setTotalOpportunities] = useState(0)
  const itemsPerPage = 20
  const [filters, setFilters] = useState({
    minScore: 0,
    search: '',
    agency: '',
    showApplied: true,
    sortBy: 'score' // score, dueDate, postedDate
  })
  const [appliedOpportunities, setAppliedOpportunities] = useState(() => {
    const saved = localStorage.getItem('appliedOpportunities')
    return saved ? JSON.parse(saved) : []
  })
  const [selectedOpportunity, setSelectedOpportunity] = useState(null)
  const [allOpportunities, setAllOpportunities] = useState([])
  const [isFetchingAll, setIsFetchingAll] = useState(false)

  useEffect(() => {
    fetchAllOpportunities()
  }, [])

  useEffect(() => {
    localStorage.setItem('appliedOpportunities', JSON.stringify(appliedOpportunities))
  }, [appliedOpportunities])

  const fetchAllOpportunities = async () => {
    try {
      setLoading(true)
      setIsFetchingAll(true)
      let allData = []
      let page = 0
      const limit = 100 // Fetch in chunks of 100
      
      // First, get initial batch to show something quickly
      const firstResponse = await axios.get('/api/opportunities', {
        params: { minScore: 0, limit: limit, offset: 0 }
      })
      
      if (firstResponse.data.opportunities) {
        allData = [...firstResponse.data.opportunities]
        setAllOpportunities(allData)
        setTotalOpportunities(allData.length)
        setLoading(false) // Stop showing loading after first batch
      }

      // Continue fetching remaining data in background
      while (true) {
        page++
        const response = await axios.get('/api/opportunities', {
          params: { minScore: 0, limit: limit, offset: page * limit }
        })
        
        if (!response.data.opportunities || response.data.opportunities.length === 0) {
          break
        }
        
        allData = [...allData, ...response.data.opportunities]
        setAllOpportunities(allData)
        setTotalOpportunities(allData.length)
        
        // If we got less than the limit, we've reached the end
        if (response.data.opportunities.length < limit) {
          break
        }
      }
      
      setError(null)
    } catch (err) {
      setError('Failed to fetch opportunities')
      console.error(err)
      setLoading(false)
    } finally {
      setIsFetchingAll(false)
    }
  }

  // Helper function to render formatted summary
  const renderFormattedSummary = (summary) => {
    if (!summary) return null;
    
    // Split by newlines and process each line
    return summary.split('\\n').map((line, index) => {
      // Replace **text** with bold
      const processedLine = line.replace(/\*\*([^*]+)\*\*/g, '<strong class="text-white font-semibold">$1</strong>');
      
      // Check if line starts with * for bullet point
      if (line.trim().startsWith('*')) {
        return (
          <li 
            key={index} 
            className="ml-4 text-gray-300"
            dangerouslySetInnerHTML={{ __html: processedLine.substring(1).trim() }}
          />
        );
      }
      
      // Regular line
      return (
        <div 
          key={index} 
          className="text-gray-300"
          dangerouslySetInnerHTML={{ __html: processedLine }}
        />
      );
    });
  };

  const getScoreColor = (score) => {
    if (score >= 8) return 'text-green-400 bg-green-400/10'
    if (score >= 6) return 'text-yellow-400 bg-yellow-400/10'
    return 'text-red-400 bg-red-400/10'
  }

  const getDaysUntilDue = (dueDate) => {
    if (!dueDate) return null
    const days = differenceInDays(parseISO(dueDate), new Date())
    return days
  }

  const getDueDateColor = (days) => {
    if (days === null) return 'text-gray-400'
    if (days < 0) return 'text-red-400'
    if (days <= 7) return 'text-orange-400'
    if (days <= 14) return 'text-yellow-400'
    return 'text-green-400'
  }

  const filteredOpportunities = allOpportunities
    .filter(opp => {
      if (filters.minScore && opp.aiScore < filters.minScore) return false
      if (filters.search && !opp.title.toLowerCase().includes(filters.search.toLowerCase()) &&
          !opp.description.toLowerCase().includes(filters.search.toLowerCase())) return false
      if (filters.agency && !opp.agency.toLowerCase().includes(filters.agency.toLowerCase())) return false
      if (!filters.showApplied && appliedOpportunities.includes(opp.id)) return false
      return true
    })
    .sort((a, b) => {
      switch (filters.sortBy) {
        case 'score':
          return b.aiScore - a.aiScore
        case 'dueDate':
          if (!a.dueDate) return 1
          if (!b.dueDate) return -1
          return new Date(a.dueDate) - new Date(b.dueDate)
        case 'postedDate':
          return new Date(b.postedDate) - new Date(a.postedDate)
        default:
          return 0
      }
    })

  const totalFilteredOpportunities = filteredOpportunities.length
  const totalPages = Math.ceil(totalFilteredOpportunities / itemsPerPage)
  const paginatedOpportunities = filteredOpportunities.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  )

  const agencies = [...new Set(allOpportunities.map(opp => opp.agency.split('.')[0]))]

  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1)
  }, [filters.minScore, filters.search, filters.agency, filters.showApplied, filters.sortBy])

  return (
    <div className="min-h-screen bg-black text-white">
      {/* Header */}
      <header className="bg-gray-900 border-b border-gray-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold">SBIR Opportunities Dashboard</h1>
              <p className="text-sm text-gray-400 mt-1">
                {totalOpportunities} total opportunities • {totalFilteredOpportunities} filtered • {appliedOpportunities.length} applied
                {isFetchingAll && <span className="ml-2 text-blue-400">(Loading more...)</span>}
              </p>
            </div>
            <button
              onClick={fetchAllOpportunities}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg transition"
            >
              <RefreshCw className={`w-4 h-4 ${isFetchingAll ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        </div>
      </header>

      {/* Filters */}
      <div className="bg-gray-900/50 border-b border-gray-800 sticky top-0 z-10 backdrop-blur">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex flex-wrap gap-4">
            <div className="flex-1 min-w-[200px]">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search opportunities..."
                  value={filters.search}
                  onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
                  className="w-full pl-10 pr-4 py-2 bg-gray-800 border border-gray-700 rounded-lg focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>
            
            <select
              value={filters.minScore}
              onChange={(e) => setFilters(prev => ({ ...prev, minScore: parseInt(e.target.value) }))}
              className="px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg focus:outline-none focus:border-blue-500"
            >
              <option value="0">All Scores</option>
              <option value="6">Score ≥ 6</option>
              <option value="7">Score ≥ 7</option>
              <option value="8">Score ≥ 8</option>
            </select>

            <select
              value={filters.agency}
              onChange={(e) => setFilters(prev => ({ ...prev, agency: e.target.value }))}
              className="px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg focus:outline-none focus:border-blue-500"
            >
              <option value="">All Agencies</option>
              {agencies.map(agency => (
                <option key={agency} value={agency}>{agency}</option>
              ))}
            </select>

            <select
              value={filters.sortBy}
              onChange={(e) => setFilters(prev => ({ ...prev, sortBy: e.target.value }))}
              className="px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg focus:outline-none focus:border-blue-500"
            >
              <option value="score">Sort by Score</option>
              <option value="dueDate">Sort by Due Date</option>
              <option value="postedDate">Sort by Posted Date</option>
            </select>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={filters.showApplied}
                onChange={(e) => setFilters(prev => ({ ...prev, showApplied: e.target.checked }))}
                className="rounded border-gray-600 bg-gray-800 text-blue-600 focus:ring-blue-500"
              />
              <span className="text-sm">Show Applied</span>
            </label>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {loading ? (
          <div className="text-center py-12">
            <RefreshCw className="w-8 h-8 animate-spin mx-auto text-blue-500" />
            <p className="mt-4 text-gray-400">Loading opportunities...</p>
          </div>
        ) : error ? (
          <div className="text-center py-12">
            <AlertCircle className="w-8 h-8 mx-auto text-red-500" />
            <p className="mt-4 text-red-400">{error}</p>
          </div>
        ) : (
          <>
            <div className="grid gap-4">
              {paginatedOpportunities.map(opp => {
                const daysUntilDue = getDaysUntilDue(opp.dueDate)
                const isApplied = appliedOpportunities.includes(opp.id)
                
                return (
                  <div
                    key={opp.id}
                    className="bg-gray-900 border border-gray-800 rounded-lg p-6 hover:border-gray-700 transition cursor-pointer"
                    onClick={() => setSelectedOpportunity(opp)}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-4 mb-2">
                          <h3 className="text-lg font-semibold">{opp.title}</h3>
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${getScoreColor(opp.aiScore)}`}>
                            Score: {opp.aiScore}
                          </span>
                          {isApplied && (
                            <span className="px-2 py-1 rounded-full text-xs font-medium bg-green-400/10 text-green-400">
                              Applied
                            </span>
                          )}
                        </div>
                        
                        <p className="text-gray-400 text-sm mb-3">{opp.description}</p>
                        
                        <div className="flex flex-wrap gap-4 text-sm">
                          <div className="flex items-center gap-1 text-gray-400">
                            <Building2 className="w-4 h-4" />
                            <span>{opp.agency.split('.').slice(0, 2).join(' · ')}</span>
                          </div>
                          
                          <div className="flex items-center gap-1 text-gray-400">
                            <Calendar className="w-4 h-4" />
                            <span>Posted: {format(parseISO(opp.postedDate), 'MMM d, yyyy')}</span>
                          </div>
                          
                          {opp.dueDate && (
                            <div className={`flex items-center gap-1 ${getDueDateColor(daysUntilDue)}`}>
                              <Clock className="w-4 h-4" />
                              <span>
                                Due: {format(parseISO(opp.dueDate), 'MMM d, yyyy')}
                                {daysUntilDue !== null && (
                                  <span className="ml-1">
                                    ({daysUntilDue < 0 ? 'Expired' : `${daysUntilDue} days`})
                                  </span>
                                )}
                              </span>
                            </div>
                          )}
                          
                          {opp.amount && !isNaN(opp.amount) && (
                            <div className="flex items-center gap-1 text-gray-400">
                              <DollarSign className="w-4 h-4" />
                              <span>${parseFloat(opp.amount).toLocaleString()}</span>
                            </div>
                          )}
                        </div>
                      </div>
                      
                      <div className="flex flex-col gap-2">
                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            toggleApplied(opp.id)
                          }}
                          className={`p-2 rounded-lg transition ${
                            isApplied 
                              ? 'bg-green-600 hover:bg-green-700 text-white' 
                              : 'bg-gray-800 hover:bg-gray-700 text-gray-400'
                          }`}
                        >
                          <CheckCircle className="w-5 h-5" />
                        </button>
                        
                        <a
                          href={opp.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="p-2 bg-gray-800 hover:bg-gray-700 rounded-lg transition text-gray-400"
                        >
                          <ExternalLink className="w-5 h-5" />
                        </a>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="mt-8 flex items-center justify-center gap-2">
                <button
                  onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                  disabled={currentPage === 1}
                  className="px-3 py-2 bg-gray-800 hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition"
                >
                  Previous
                </button>
                
                <div className="flex items-center gap-1">
                  {[...Array(Math.min(7, totalPages))].map((_, idx) => {
                    let pageNum
                    if (totalPages <= 7) {
                      pageNum = idx + 1
                    } else if (currentPage <= 4) {
                      pageNum = idx + 1
                    } else if (currentPage >= totalPages - 3) {
                      pageNum = totalPages - 6 + idx
                    } else {
                      pageNum = currentPage - 3 + idx
                    }
                    
                    if (pageNum < 1 || pageNum > totalPages) return null
                    
                    return (
                      <button
                        key={pageNum}
                        onClick={() => setCurrentPage(pageNum)}
                        className={`w-10 h-10 rounded-lg transition ${
                          currentPage === pageNum
                            ? 'bg-blue-600 text-white'
                            : 'bg-gray-800 hover:bg-gray-700 text-gray-400'
                        }`}
                      >
                        {pageNum}
                      </button>
                    )
                  })}
                </div>
                
                <button
                  onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                  disabled={currentPage === totalPages}
                  className="px-3 py-2 bg-gray-800 hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition"
                >
                  Next
                </button>
                
                <span className="ml-4 text-sm text-gray-400">
                  Page {currentPage} of {totalPages}
                </span>
              </div>
            )}
          </>
        )}
      </main>

      {/* Detail Modal */}
      {selectedOpportunity && (
        <div 
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={() => setSelectedOpportunity(null)}
        >
          <div 
            className="bg-gray-900 border border-gray-800 rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto custom-scrollbar"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 bg-gray-900 border-b border-gray-800 p-6 flex items-start justify-between">
              <div>
                <h2 className="text-2xl font-bold mb-2">{selectedOpportunity.title}</h2>
                <div className="flex items-center gap-3">
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${getScoreColor(selectedOpportunity.aiScore)}`}>
                    Score: {selectedOpportunity.aiScore}
                  </span>
                  {appliedOpportunities.includes(selectedOpportunity.id) && (
                    <span className="px-3 py-1 rounded-full text-sm font-medium bg-green-400/10 text-green-400">
                      Applied
                    </span>
                  )}
                </div>
              </div>
              <button
                onClick={() => setSelectedOpportunity(null)}
                className="p-2 hover:bg-gray-800 rounded-lg transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-6 space-y-6">
              <section>
                <h3 className="text-lg font-semibold mb-3">Overview</h3>
                <p className="text-gray-300">{selectedOpportunity.description}</p>
              </section>

              <section>
                <h3 className="text-lg font-semibold mb-3">AI Analysis</h3>
                <div className="bg-gray-800 p-4 rounded-lg">
                  <div className="space-y-1">
                    {renderFormattedSummary(selectedOpportunity.aiSummary)}
                  </div>
                  
                  {selectedOpportunity.fullAnalysis && (
                    <>
                      <div className="grid grid-cols-2 gap-4 mb-4">
                        <div>
                          <h4 className="text-sm font-medium text-gray-400 mb-1">Complexity</h4>
                          <p className="text-white">{selectedOpportunity.fullAnalysis.effort.complexity}</p>
                        </div>
                        <div>
                          <h4 className="text-sm font-medium text-gray-400 mb-1">Duration</h4>
                          <p className="text-white">{selectedOpportunity.fullAnalysis.effort.estimatedDuration}</p>
                        </div>
                      </div>
                      
                      <div className="mb-4">
                        <h4 className="text-sm font-medium text-gray-400 mb-2">Key Technologies</h4>
                        <div className="flex flex-wrap gap-2">
                          {selectedOpportunity.fullAnalysis.winStrategy.keyTechnologies.map((tech, i) => (
                            <span key={i} className="px-2 py-1 bg-blue-600/20 text-blue-400 rounded text-sm">
                              {tech}
                            </span>
                          ))}
                        </div>
                      </div>
                      
                      <div>
                        <h4 className="text-sm font-medium text-gray-400 mb-2">Differentiators</h4>
                        <ul className="list-disc list-inside text-gray-300 space-y-1">
                          {selectedOpportunity.fullAnalysis.winStrategy.differentiators.map((diff, i) => (
                            <li key={i} className="text-sm">{diff}</li>
                          ))}
                        </ul>
                      </div>
                    </>
                  )}
                </div>
              </section>

              <section>
                <h3 className="text-lg font-semibold mb-3">Details</h3>
                <dl className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <dt className="text-sm font-medium text-gray-400">Agency</dt>
                    <dd className="text-white mt-1">{selectedOpportunity.agency}</dd>
                  </div>
                  <div>
                    <dt className="text-sm font-medium text-gray-400">NAICS Code</dt>
                    <dd className="text-white mt-1">{selectedOpportunity.rawData?.naicsCode}</dd>
                  </div>
                  <div>
                    <dt className="text-sm font-medium text-gray-400">Posted Date</dt>
                    <dd className="text-white mt-1">{format(parseISO(selectedOpportunity.postedDate), 'MMMM d, yyyy')}</dd>
                  </div>
                  <div>
                    <dt className="text-sm font-medium text-gray-400">Due Date</dt>
                    <dd className="text-white mt-1">
                      {selectedOpportunity.dueDate 
                        ? format(parseISO(selectedOpportunity.dueDate), 'MMMM d, yyyy h:mm a')
                        : 'Not specified'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-sm font-medium text-gray-400">Solicitation Number</dt>
                    <dd className="text-white mt-1">{selectedOpportunity.rawData?.solicitationNumber}</dd>
                  </div>
                  <div>
                    <dt className="text-sm font-medium text-gray-400">Place of Performance</dt>
                    <dd className="text-white mt-1">
                      {selectedOpportunity.rawData?.placeOfPerformance?.streetAddress || 
                       selectedOpportunity.rawData?.placeOfPerformance?.city?.name || 
                       selectedOpportunity.rawData?.placeOfPerformance?.state?.name || 
                       'Not specified'}
                    </dd>
                  </div>
                </dl>
              </section>

              {selectedOpportunity.rawData?.pointOfContact && (
                <section>
                  <h3 className="text-lg font-semibold mb-3">Points of Contact</h3>
                  <div className="space-y-3">
                    {selectedOpportunity.rawData.pointOfContact.map((contact, i) => (
                      <div key={i} className="bg-gray-800 p-4 rounded-lg">
                        <p className="font-medium">{contact.fullName}</p>
                        <p className="text-sm text-gray-400">{contact.email}</p>
                        {contact.phone && <p className="text-sm text-gray-400">{contact.phone}</p>}
                      </div>
                    ))}
                  </div>
                </section>
              )}

              <section className="flex gap-4">
                <button
                  onClick={() => toggleApplied(selectedOpportunity.id)}
                  className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-lg font-medium transition ${
                    appliedOpportunities.includes(selectedOpportunity.id)
                      ? 'bg-green-600 hover:bg-green-700 text-white'
                      : 'bg-gray-800 hover:bg-gray-700 text-gray-300'
                  }`}
                >
                  <CheckCircle className="w-5 h-5" />
                  {appliedOpportunities.includes(selectedOpportunity.id) ? 'Applied' : 'Mark as Applied'}
                </button>
                
                <a
                  href={selectedOpportunity.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-blue-600 hover:bg-blue-700 rounded-lg font-medium transition"
                >
                  <ExternalLink className="w-5 h-5" />
                  View on SAM.gov
                </a>
              </section>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default App